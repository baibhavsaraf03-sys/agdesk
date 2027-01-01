mkdir -p /tmp/o; cd /tmp/o
UA="Mozilla/5.0 ledgedesk.com"
for u in https://pdmo.gov.np https://pdmo.gov.np/en https://pdmo.gov.np/category/monthly-report https://pdmo.gov.np/sitemap.xml https://pdmo.gov.np/pages/monthly-report; do n=$(echo $u | tr -c 'a-z0-9' _); curl -sL -m 60 -A "$UA" -w "%{http_code} %{url_effective} %{size_download}\n" -o $n.html "$u" >> log.txt 2>&1; done
get(){ curl -sL -m 90 -A "$UA" -w "$1 %{http_code} %{size_download}\n" -o $1.pdf "$2" >> log.txt; pdftotext -layout $1.pdf $1.txt; rm -f $1.pdf; }
get m2082_11 "https://giwmscdntwo.gov.np/media/files/Falgun%20(1)_njxxw9p.pdf"
get m2082_08 "https://giwmscdnone.gov.np/media/files/2082%20Mansir_ockvqyj.pdf"
get m2082_04 "https://giwmscdntwo.gov.np/media/pdf_upload/82%20sharwan1_brhntvd.pdf"
get b2082 "https://giwmscdnone.gov.np/media/files/Bulletin_Sarbajanik%20Rin%20byabasthapan_okqiegu.pdf"
get b2081 "https://giwmscdnone.gov.np/media/files/Final%20Bulletine_pdkgvs1.pdf"
get b2080 "https://giwmscdnone.gov.np/media/files/Public-debt-bulletin_2080-Vol-1707292563.pdf"
get q2078 "https://giwmscdnone.gov.np/media/files/PDMO_1st_Quarter_Report_207879_Draft_1639375533-1676269500.pdf"
get mtds "https://giwmscdntwo.gov.np/media/files/MTEF%20Data_MTDS%20Report_Final-1%202024_sgwmrih.pdf"
