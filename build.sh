set -e
rm -rf dist && mkdir -p dist
cp -r *.html divisions assets robots.txt sitemap.xml dist/
# swap the small preview photos for full-size ones from Pexels (keeps the preview photo if a download fails)
P="auto=compress&cs=tinysrgb&fit=crop"
get() { # ids dest w h
  for id in $(echo "$1" | tr ',' ' '); do for ext in jpeg jpg; do
    if curl -fsSL "https://images.pexels.com/photos/$id/pexels-photo-$id.$ext?$P&w=$3&h=$4" -o /tmp/img.jpg 2>/dev/null && [ -s /tmp/img.jpg ]; then mv /tmp/img.jpg "dist/assets/img/$2"; echo "ok $2 <- $id.$ext $(wc -c < dist/assets/img/$2)"; return 0; fi
  done; done; echo "FAILED $2"
}
D=divisions
get 16459372,8846911,9263510,31385116 $D/diplomacy.jpg 1600 1067
get 33175650 $D/market-entry.jpg 1600 1067
get 11391951 $D/investment.jpg 1600 1067
get 22718136 $D/corporate-consultancy.jpg 1600 1067
get 8470057 $D/project-management.jpg 1600 1067
get 5505119 $D/engineering.jpg 1600 1067
get 3207536 $D/oil-gas-energy.jpg 1600 1067
get 9806482 $D/international-trade.jpg 1600 1067
get 11781701 $D/procurement-logistics.jpg 1600 1067
get 267885 $D/education-training.jpg 1600 1067
get 5480781 $D/information-technology.jpg 1600 1067
get 1072824 $D/environmental-management.jpg 1600 1067
get 37588458 $D/electrical-technical.jpg 1600 1067
get 9550363,1440504,19837529,19316517 $D/printing-publishing.jpg 1600 1067
get 8939052 handshake.jpg 1400 933
get 4118101 hero-skyline.jpg 1800 1013
get 31730305 about-building.jpg 600 600
