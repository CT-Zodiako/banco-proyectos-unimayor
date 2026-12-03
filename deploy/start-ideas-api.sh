#!/bin/sh
# Runs from /docker-entrypoint.d/ before Nginx starts: launches the private ideas API in the background on port 3000
# (PORT is Nginx's own variable, so it is overridden for this process only). It only starts when it is configured;
# otherwise the public site works as always and /api answers 502.
if [ -z "$SESSION_SECRET" ] || [ -z "$GOOGLE_CLIENT_ID" ] || [ -z "$FIREBASE_SERVICE_ACCOUNT" ]; then
    echo "ideas-api: disabled (set SESSION_SECRET, GOOGLE_CLIENT_ID and FIREBASE_SERVICE_ACCOUNT to enable the private Banco de ideas)"
    exit 0
fi
(
    cd /opt/ideas-api || exit 1
    while true; do
        PORT=3000 node src/server.js
        echo "ideas-api: exited, restarting in 5 seconds"
        sleep 5
    done
) &
echo "ideas-api: started"
