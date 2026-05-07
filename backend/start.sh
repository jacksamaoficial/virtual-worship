#!/bin/bash
# Start the FastAPI backend
cd "$(dirname "$0")"
source venv/bin/activate
nohup uvicorn server:app --host 127.0.0.1 --port 8000 --workers 2 > logs/uvicorn.log 2>&1 &
echo $! > logs/uvicorn.pid
echo "Backend started with PID $(cat logs/uvicorn.pid)"
