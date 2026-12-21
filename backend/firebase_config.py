import firebase_admin
from firebase_admin import credentials, firestore
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

cred = credentials.Certificate(
    os.path.join(BASE_DIR, "..", "firebase", "public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json")
)

if not firebase_admin._apps:
    firebase_admin.initialize_app(cred)

db = firestore.client()
