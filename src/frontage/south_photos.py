from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import roth_references as ref
from PIL import Image,ImageOps
ref.root=Path(__file__).resolve().parent/'south'
ref.root.mkdir(exist_ok=True)
urls=["https://calendarmedia.blob.core.windows.net/assets/86024f28-61bc-4739-8f56-c9b933ace870.jpg","https://www.stonybrook.edu/commcms/italian_studies/about/_T--Stony_Brook--melville.jpg","https://images.squarespace-cdn.com/content/v1/592f10f81e5b6c678644f67f/774ad8e5-fc33-4edf-9476-00bb8e04a4fa/SBU%2BMelville%2BLibrary_Kenneth%2BC.%2BZirkel_Wikimedia%2BCommons_Free%2BUse.jpg","https://calendarmedia.blob.core.windows.net/assets/dd00497e-f01c-49a2-97b8-7b866bc0e596.jpg","https://upload.wikimedia.org/wikipedia/commons/3/36/MelvilleLibraryStonyBrookUniversity.jpg"]
with ThreadPoolExecutor(3) as pool:
    jobs=[pool.submit(ref.photo,'lib'+str(i),url) for i,url in enumerate(urls)]
    for t in jobs:
        if t.exception():print(t.exception())
for p in ref.root.glob('*.jpg'):
    ImageOps.contain(Image.open(p),(585,466)).save(p.parent.parent/(p.stem+'_review.jpg'))
