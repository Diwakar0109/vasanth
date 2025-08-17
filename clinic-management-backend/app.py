# app.py

from flask import Flask, request, jsonify
from pymongo import MongoClient
from bson import ObjectId
import json
from datetime import datetime, date
from flask_cors import CORS
from flask_bcrypt import Bcrypt
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required, JWTManager
from flask import Flask, request, jsonify, Response
from flask.json.provider import DefaultJSONProvider

# Helper to handle MongoDB ObjectId serialization
class JSONEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, ObjectId):
            return str(o)
        if isinstance(o, (datetime, date)):
            return o.isoformat()
        return super().default(o)

class MongoJSONProvider(DefaultJSONProvider):
    def __init__(self, app):
        super().__init__(app)
        self.default = JSONEncoder().default



# --- App Initialization ---
app = Flask(__name__)
app.json = MongoJSONProvider(app)  # <-- THIS IS THE NEW, CORRECT WAY
CORS(app) # Allow cross-origin requests

# --- Configuration ---
app.config["MONGO_URI"] = "mongodb+srv://clinic_user:0oBfUi9tyNkHPWAB@cluster1.lnrne9b.mongodb.net/?retryWrites=true&w=majority&appName=Cluster1"
app.config["JWT_SECRET_KEY"] = "your-super-secret-key" # Change this!
app.config["SECRET_KEY"] = "another-secret-key"

# --- Extensions Initialization ---
mongo = MongoClient(app.config["MONGO_URI"])
db = mongo.clinicDB
bcrypt = Bcrypt(app)
jwt = JWTManager(app)

# --- Helper Functions ---
def get_user_role():
    """Gets the role of the currently logged-in user."""
    current_user_email = get_jwt_identity()
    user = db.users.find_one({"email": current_user_email})
    return user['role'] if user else None

# --- User Management & Authentication ---

@app.route("/api/register", methods=["POST"])
@jwt_required()
def register_user():
    """Admin endpoint to register new users (Doctor, Nurse, etc.)."""
    if get_user_role() != 'admin':
        return jsonify({"msg": "Admin access required"}), 403

    email = request.json.get("email", None)
    password = request.json.get("password", None)
    name = request.json.get("name", None)
    role = request.json.get("role", None)

    if not email or not password or not role or not name:
        return jsonify({"msg": "Missing required fields"}), 400
    if role not in ['doctor', 'nurse', 'medical_shop']:
        return jsonify({"msg": "Invalid role specified"}), 400

    if db.users.find_one({"email": email}):
        return jsonify({"msg": "User already exists"}), 409

    hashed_password = bcrypt.generate_password_hash(password).decode('utf-8')
    db.users.insert_one({"email": email, "password": hashed_password, "name": name, "role": role})

    return jsonify({"msg": f"{role.capitalize()} registered successfully"}), 201

@app.route("/api/login", methods=["POST"])
def login():
    email = request.json.get("email", None)
    password = request.json.get("password", None)

    user = db.users.find_one({"email": email})
    if user and bcrypt.check_password_hash(user['password'], password):
        access_token = create_access_token(identity=email)
        return jsonify(access_token=access_token, role=user['role'], name=user['name'])
    
    return jsonify({"msg": "Bad username or password"}), 401

# --- Admin Dashboard ---
@app.route("/api/admin/users", methods=["GET"])
@jwt_required()
def get_all_users():
    if get_user_role() != 'admin':
        return jsonify({"msg": "Admin access required"}), 403
    
    users = list(db.users.find({}, {"password": 0})) # Exclude passwords
    return jsonify(users)

# --- Nurse Dashboard ---

@app.route("/api/nurse/add-token", methods=["POST"])
@jwt_required()
def add_patient_token():
    if get_user_role() != 'nurse':
        return jsonify({"msg": "Nurse access required"}), 403

    data = request.json
    phone = data.get('phone')
    name = data.get('name')
    age = data.get('age')

    if not phone or not name:
        return jsonify({"msg": "Name and phone number are required"}), 400

    # Find or create patient
    patient = db.patients.find_one({"phone": phone})
    if not patient:
        patient_id = db.patients.insert_one({
            "name": name, 
            "phone": phone, 
            "age": age, 
            "consultations": []
        }).inserted_id
    else:
        patient_id = patient['_id']
        # Update name if it has changed
        if patient['name'] != name:
            db.patients.update_one({"_id": patient_id}, {"$set": {"name": name}})


    # Check if already in queue for today
    today_str = date.today().isoformat()
    if db.daily_queue.find_one({"patient_id": patient_id, "date": today_str}):
        return jsonify({"msg": "Patient is already in today's queue"}), 409

    # Create a new token for the day
    today_queue_count = db.daily_queue.count_documents({"date": today_str})
    token_number = today_queue_count + 1

    db.daily_queue.insert_one({
        "token_number": token_number,
        "patient_id": patient_id,
        "patient_name": name,
        "date": today_str,
        "status": "waiting" # waiting, completed
    })

    return jsonify({"msg": f"Token #{token_number} created for {name}"}), 201

@app.route("/api/nurse/queue", methods=["GET"])
@jwt_required()
def get_nurse_queue():
    if get_user_role() != 'nurse':
        return jsonify({"msg": "Access denied"}), 403
    today_str = date.today().isoformat()
    queue = list(db.daily_queue.find({"date": today_str}).sort("token_number", 1))
    return jsonify(queue)

# --- Doctor Dashboard ---

@app.route("/api/doctor/queue", methods=["GET"])
@jwt_required()
def get_doctor_queue():
    if get_user_role() != 'doctor':
        return jsonify({"msg": "Doctor access required"}), 403
    today_str = date.today().isoformat()
    # Doctor sees only patients who are waiting
    queue = list(db.daily_queue.find({"date": today_str, "status": "waiting"}).sort("token_number", 1))
    return jsonify(queue)

@app.route("/api/doctor/patient/<patient_id>", methods=["GET"])
@jwt_required()
def get_patient_history(patient_id):
    if get_user_role() != 'doctor':
        return jsonify({"msg": "Doctor access required"}), 403
    
    patient = db.patients.find_one({"_id": ObjectId(patient_id)})
    if not patient:
        return jsonify({"msg": "Patient not found"}), 404
        
    return jsonify(patient)

@app.route("/api/doctor/consultation/<patient_id>", methods=["POST", "PUT"])
@jwt_required()
def manage_consultation(patient_id):
    if get_user_role() != 'doctor':
        return jsonify({"msg": "Doctor access required"}), 403

    data = request.json
    consultation_id_str = data.get("consultation_id")
    
    new_consultation_data = {
        "date": datetime.now(),
        "diagnosis": data.get("diagnosis"),
        "prescription": data.get("prescription", []), # Expects a list of {'medicine': 'name', 'dosage': '...'}
        "follow_up_date": data.get("follow_up_date"),
        "status": "completed" # Status of the consultation itself
    }

    if request.method == "POST": # Add new consultation
        consultation_id = ObjectId()
        new_consultation_data["consultation_id"] = consultation_id
        db.patients.update_one(
            {"_id": ObjectId(patient_id)},
            {"$push": {"consultations": new_consultation_data}}
        )
        # Mark patient as 'completed' in today's queue
        today_str = date.today().isoformat()
        db.daily_queue.update_one(
            {"patient_id": ObjectId(patient_id), "date": today_str},
            {"$set": {"status": "completed"}}
        )

        # Placeholder for sending SMS
        # send_sms_notification(patient_id, data.get("follow_up_date"))

        return jsonify({"msg": "Consultation saved successfully", "consultation_id": str(consultation_id)}), 201

    if request.method == "PUT": # Edit existing consultation
        if not consultation_id_str:
            return jsonify({"msg": "Consultation ID is required for editing"}), 400
        
        # We update only the fields that can be edited
        update_fields = {
            "consultations.$.diagnosis": data.get("diagnosis"),
            "consultations.$.prescription": data.get("prescription", []),
            "consultations.$.follow_up_date": data.get("follow_up_date")
        }
        
        result = db.patients.update_one(
            {"_id": ObjectId(patient_id), "consultations.consultation_id": ObjectId(consultation_id_str)},
            {"$set": update_fields}
        )

        if result.modified_count == 0:
            return jsonify({"msg": "Could not find or update consultation"}), 404
        
        return jsonify({"msg": "Consultation updated successfully"}), 200

# --- Medical Shop Dashboard ---

@app.route("/api/medical-shop/prescriptions", methods=["GET"])
@jwt_required()
def get_pending_prescriptions():
    if get_user_role() != 'medical_shop':
        return jsonify({"msg": "Medical shop access required"}), 403

    today_str = date.today().isoformat()
    # Find patients who were marked as 'completed' today
    completed_patients_q = db.daily_queue.find({"date": today_str, "status": "completed"})
    completed_patient_ids = [p['patient_id'] for p in completed_patients_q]

    # Find the latest consultation for these patients that hasn't been dispensed
    pipeline = [
        {"$match": {"_id": {"$in": completed_patient_ids}}},
        {"$unwind": "$consultations"},
        {"$match": {"consultations.status": "completed"}},
        {"$sort": {"consultations.date": -1}},
        {"$group": {
            "_id": "$_id",
            "name": {"$first": "$name"},
            "phone": {"$first": "$phone"},
            "latest_consultation": {"$first": "$consultations"}
        }}
    ]
    prescriptions = list(db.patients.aggregate(pipeline))
    return jsonify(prescriptions)

@app.route("/api/medical-shop/dispense", methods=["PUT"])
@jwt_required()
def dispense_medicines():
    if get_user_role() != 'medical_shop':
        return jsonify({"msg": "Medical shop access required"}), 403

    data = request.json
    patient_id = data.get('patient_id')
    consultation_id = data.get('consultation_id')
    updated_prescription = data.get('prescription') # list of meds with 'dispensed' boolean
    amount = data.get('amount')
    
    current_user_email = get_jwt_identity()
    user = db.users.find_one({"email": current_user_email})

    result = db.patients.update_one(
        {"_id": ObjectId(patient_id), "consultations.consultation_id": ObjectId(consultation_id)},
        {"$set": {
            "consultations.$.prescription": updated_prescription,
            "consultations.$.status": "dispensed",
            "consultations.$.dispense_details": {
                "dispensed_by": user['name'],
                "amount": amount,
                "date": datetime.now()
            }
        }}
    )

    if result.modified_count == 0:
        return jsonify({"msg": "Could not find or update prescription"}), 404
        
    return jsonify({"msg": "Medicines marked as dispensed"}), 200


if __name__ == '__main__':
    # On first run, create an admin user
    if not db.users.find_one({"role": "admin"}):
        print("Creating admin user...")
        admin_pass = bcrypt.generate_password_hash("admin123").decode('utf-8')
        db.users.insert_one({
            "email": "admin@clinic.com",
            "password": admin_pass,
            "name": "Admin User",
            "role": "admin"
        })
        print("Admin user created with email: admin@clinic.com and password: admin123")
    app.run(debug=True, port=5001)