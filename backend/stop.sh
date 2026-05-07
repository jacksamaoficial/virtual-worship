#!/bin/bash
if [ -f "$(dirname "$0")/logs/uvicorn.pid" ]; then
    kill $(cat "$(dirname "$0")/logs/uvicorn.pid") 2>/dev/null
    rm "$(dirname "$0")/logs/uvicorn.pid"
    echo "Backend stopped"
else
    pkill -f "uvicorn server:app" && echo "Backend stopped" || echo "Backend not running"
fi
