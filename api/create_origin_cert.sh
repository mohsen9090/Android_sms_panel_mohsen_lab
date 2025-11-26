#!/usr/bin/env bash
ZONE_ID="416380ad2aab593ef136383ac2fdcffa"
CF_TOKEN="fpmVGU48QFGCtLKU1JxxqPW78SLhRQWyjZepNdRk"

curl -X POST "https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/ssl/origin_ca/certificates" \
  -H "Authorization: Bearer ${CF_TOKEN}" \
  -H "Content-Type: application/json" \
  --data '{
    "hostnames": ["*.example.com","example.com"],
    "request_type": "origin-rsa",
    "requested_validity": 5475
  }'
