import os
import json
import requests
from OTXv2 import OTXv2

# Envs
OTX_API_KEY = os.getenv('OTX_API_KEY')
INGEST_URL = os.getenv('CYBERAEGIS_API_URL')
AUTH_TOKEN = os.getenv('CYBERAEGIS_AUTH_TOKEN')

def get_threats():
    if not OTX_API_KEY:
        print("OTX_API_KEY not found.")
        return []
        
    otx = OTXv2(OTX_API_KEY)
    pulses = otx.getsince(None, limit=10) # 10 pulse terakhir
    
    indicators = []
    for pulse in pulses:
        for indicator in pulse.get('indicators', []):
            if indicator['type'] == 'domain' or indicator['type'] == 'URL':
                indicators.append({
                    'url': indicator['indicator'],
                    'domain': indicator['indicator'] if indicator['type'] == 'domain' else indicator['indicator'].split('/')[2],
                    'source': 'AlienVault OTX'
                })
    return indicators

def send_to_cyberaegis(threats):
    headers = {
        'Authorization': f'Bearer {AUTH_TOKEN}',
        'Content-Type': 'application/json'
    }
    
    for threat in threats:
        try:
            res = requests.post(f"{INGEST_URL}/api/ingest", json=threat, headers=headers)
            print(f"Sent {threat['url']} - Status: {res.status_code}")
        except Exception as e:
            print(f"Failed to send: {e}")

if __name__ == "__main__":
    threats = get_threats()
    print(f"Found {len(threats)} threats.")
    send_to_cyberaegis(threats)
