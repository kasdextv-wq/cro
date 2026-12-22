#!/bin/bash
# постобработка страниц услуг после build_services.py
cd "$(dirname "$0")"
sed -i 's|src="uploads/assets/images/image-eeebce6db441.png"|src="../uploads/assets/images/image-eeebce6db441.png"|g; s|<body>|<body class="svc-body">|' services/*.html
python3 - <<'PY'
import glob, re
for f in glob.glob('services/*.html'):
    s = open(f, encoding='utf-8').read()
    i = s.find('<script>(function(){function c(){var b=a.contentDocument')
    if i != -1:
        j = s.find('</script>', i) + 9
        s = s[:i] + s[j:]
    s = s.replace('href="../index.html#services"', 'href="index.html"')
    open(f, 'w', encoding='utf-8').write(s)
PY
echo "постобработка готова"
