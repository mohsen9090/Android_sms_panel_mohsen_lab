#!/bin/bash
# 🔥 اسکریپت اجرای API آزمایشگاه
echo “🧹 Cleaning port 9000…” sudo fuser -k 
9000/tcp 2>/dev/null sleep 2 echo “📂 Moving 
to API directory…” cd 
/var/www/lab.claude24/api echo “✅ 
Installing dependencies…” pip3 install flask 
flask-cors gunicorn -q echo “🗄️ Initializing 
database…” python3 -c “from app import 
init_db; init_db()” echo “🚀 Starting 
Gunicorn on port 9000…” gunicorn -w 4 –bind 
0.0.0.0:9000 –timeout 120 –access-logfile 
/var/log/lab-api-access.log –error-logfile 
/var/log/lab-api-error.log –daemon app:app 
sleep 2 echo “🔍 Checking if server 
started…” if lsof -i :9000 > /dev/null 2>&1; 
then echo “✅ Server is running on port 
9000” curl -s http://127.0.0.1:9000/health | 
python3 -m json.tool else echo “❌ Failed to 
start. Check logs:” echo “ tail -f 
/var/log/lab-api-error.log”
fi
