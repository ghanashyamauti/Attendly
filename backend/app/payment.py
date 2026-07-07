import os
import json
import base64
import urllib.request
import urllib.error

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "rzp_test_T4IYLzuxUAl47F")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "eSr6e1pphL245iE3CoGSIOKv")

def get_auth_header() -> str:
    auth_str = f"{RAZORPAY_KEY_ID}:{RAZORPAY_KEY_SECRET}"
    auth_b64 = base64.b64encode(auth_str.encode("utf-8")).decode("utf-8")
    return f"Basic {auth_b64}"

def verify_and_capture_payment(payment_id: str, expected_amount_paise: int = 9900) -> dict:
    """
    Fetches the payment from Razorpay. If status is 'authorized', captures it.
    If 'captured', verifies the amount.
    Returns the payment details if successful, otherwise raises ValueError.
    """
    if not payment_id:
        raise ValueError("Payment ID is required")

    # 1. Fetch payment details
    url = f"https://api.razorpay.com/v1/payments/{payment_id}"
    req = urllib.request.Request(url)
    req.add_header("Authorization", get_auth_header())

    try:
        with urllib.request.urlopen(req) as response:
            payment_details = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        error_content = e.read().decode("utf-8")
        try:
            err_json = json.loads(error_content)
            description = err_json.get("error", {}).get("description", "Unknown Razorpay error")
        except Exception:
            description = error_content
        raise ValueError(f"Failed to fetch payment details: {description}")
    except Exception as e:
        raise ValueError(f"Connection to Razorpay failed: {str(e)}")

    status = payment_details.get("status")
    amount = payment_details.get("amount")

    # 2. Capture if authorized
    if status == "authorized":
        capture_url = f"https://api.razorpay.com/v1/payments/{payment_id}/capture"
        data = json.dumps({
            "amount": expected_amount_paise,
            "currency": "INR"
        }).encode("utf-8")
        
        req_capture = urllib.request.Request(capture_url, data=data, method="POST")
        req_capture.add_header("Authorization", get_auth_header())
        req_capture.add_header("Content-Type", "application/json")
        
        try:
            with urllib.request.urlopen(req_capture) as response:
                payment_details = json.loads(response.read().decode("utf-8"))
                status = payment_details.get("status")
                amount = payment_details.get("amount")
        except urllib.error.HTTPError as e:
            error_content = e.read().decode("utf-8")
            try:
                err_json = json.loads(error_content)
                description = err_json.get("error", {}).get("description", "Unknown Razorpay capture error")
            except Exception:
                description = error_content
            raise ValueError(f"Failed to capture payment: {description}")
        except Exception as e:
            raise ValueError(f"Razorpay capture connection failed: {str(e)}")

    # 3. Final validation of captured payment
    if status != "captured":
        raise ValueError(f"Payment status is '{status}', expected 'captured'")

    if amount != expected_amount_paise:
        raise ValueError(f"Incorrect payment amount: received {amount} paise, expected {expected_amount_paise} paise")

    return payment_details
