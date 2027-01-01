mkdir -p /tmp/o; cd /tmp/o; UA="Mozilla/5.0 (compatible; ledgedesk.com research)"
for u in content/376/monthlyreport/ content/135/2081-description-of-the-public-debt-for/ category/monthlyreport/ category/publications/ category/publications-1/; do curl -sL -m 60 -A "$UA" "https://pdmo.gov.np/$u" -o "$(echo $u | tr / _).html"; done; ls -la > log.txt
