import firebase_admin
from firebase_admin import credentials, firestore, messaging

# Initialize (Use your existing JSON path)
cred = credentials.Certificate("path/to/your/service-account.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

def send_test_push(user_id):
    # 1. Get the user's FCM token from the 'users' collection
    user_ref = db.collection("users").document(user_id).get()
    if not user_ref.exists:
        print(f"User {user_id} not found.")
        return

    fcm_token = user_ref.to_dict().get("fcmToken")
    if not fcm_token:
        print("No token found for this user.")
        return

    # 2. Build and Send the Message
    message = messaging.Message(
        notification=messaging.Notification(
            title="🧪 Test Alert",
            body="If you see this, your PWA security system is working!",
        ),
        token=fcm_token,
    )

    response = messaging.send(message)
    print(f"Successfully sent test message: {response}")

# 3. Watch for new trigger documents
def on_snapshot(col_snapshot, changes, read_time):
    for change in changes:
        if change.type.name == 'ADDED':
            data = change.document.to_dict()
            if data.get("status") == "pending":
                print(f"New test request for user: {data['userId']}")
                send_test_push(data['userId'])
                # Mark as processed so we don't send it again
                change.document.reference.update({"status": "completed"})

# Start listening
query = db.collection("test_triggers").where("status", "==", "pending")
query.watch(on_snapshot)

print("Backend listening for test triggers...")
while True:
    pass # Keep script alive