# Puts the portraits from faces.mjs on one sheet: python3 castsheet.py <folder> <out.webp>
# 4 columns; one block of 3 rows for each mood (everyday, pleased, worried), in the order of CAST in src/story.js
import sys
from PIL import Image
IDS='pip marlow juno baxter odile vane osprey magpie drake lark rook rustus'.split();S=320
sheet=Image.new('RGB',(S*4,S*9))
for m in range(3):
    for i,k in enumerate(IDS):
        im=Image.open(f'{sys.argv[1]}/{k}_{m}.png').convert('RGB');w=im.size[0]/900
        box=(290,120,880,710) if k=='rustus' else (75,60,825,810)
        sheet.paste(im.crop([round(v*w) for v in box]).resize((S,S),Image.LANCZOS),(i%4*S,(m*3+i//4)*S))
sheet.save(sys.argv[2],quality=84,method=6)
