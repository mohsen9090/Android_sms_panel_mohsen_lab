from flask import Flask, render_template_string, request, redirect, session, jsonify
import requests

app = Flask(__name__)
app.secret_key = "super_secret_lab_key_2025"  # تغییر بده بعداً

API_URL = "http://127.0.0.1:9001/api/v1/staff/login"

HTML_FORM = """
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>ورود کارمند</title>
  <style>
    body {
      background: #0b1422;
      color: #fff;
      font-family: sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
    }
    .box {
      background: #101b2d;
      padding: 25px;
      border-radius: 10px;
      width: 300px;
      box-shadow: 0 0 12px #1a2b45;
      text-align: center;
    }
    input, button {
      width: 90%;
      margin: 8px 0;
      padding: 10px;
      border: none;
      border-radius: 6px;
    }
    input { background: #0b1622; color: #fff; }
    button {
      background: #007bff;
      color: white;
      cursor: pointer;
    }
    button:hover { background: #298dff; }
    .msg { color: #ff6666; margin-top: 8px; min-height: 20px; }
  </style>
</head>
<body>
  <div class="box">
    <h2>ورود کارمند</h2>
    <form method="post">
      <input name="username" placeholder="نام کاربری" required>
      <input name="password" placeholder="رمز عبور" type="password" required>
      <button type="submit">ورود</button>
    </form>
    {% if msg %}<div class="msg">{{ msg }}</div>{% endif %}
  </div>
</body>
</html>
"""

@app.route("/", methods=["GET", "POST"])
def login():
    msg = ""
    if request.method == "POST":
        username = request.form["username"].strip()
        password = request.form["password"].strip()
        try:
            r = requests.post(API_URL, data={"username": username, "password": password}, timeout=5)
            data = r.json()
            if r.ok and "access_token" in data:
                session["token"] = data["access_token"]
                return redirect("/panel/staff-uploader.html")
            else:
                msg = "نام کاربری یا رمز اشتباه است ⚠️"
        except Exception as e:
            msg = f"❌ خطا در ارتباط با سرور ({e})"
    return render_template_string(HTML_FORM, msg=msg)

@app.route("/token")
def token_info():
    """مشاهده توکن برای تست"""
    if "token" not in session:
        return jsonify({"error": "no session"})
    return jsonify({"token": session["token"]})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=9010, debug=True)
