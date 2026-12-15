"""Build compact, locally embedded physical material channels for WebGL."""
import base64
import io
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "source"
ASSETS = dict(grass="leafy_grass", sidewalk="concrete_pavement_02", stone="granite_tile_03",
              cement="concrete_floor_03", road="asphalt_02")


def store_image(x, quality, subsampling):
    # Use 4:4:4 for vector data to preserve both components of the direction.
    a = Image.fromarray(np.clip(np.rint(x*255), 0, 255).astype(np.uint8))
    buffer = io.BytesIO()
    a.save(buffer, "JPEG", quality=quality, subsampling=subsampling, optimize=True)
    return "data:image/jpeg;base64,"+base64.b64encode(buffer.getvalue()).decode("ascii")


def pack(slot, asset):
    size = {"grass": (1536,1536), "stone": (640,960)}.get(slot, (1024,1024))
    def channel(key, rgb=False):
        with Image.open(SOURCE / f"{asset}_{key}.jpg") as img:
            if slot=="stone":
                # A single slab. The model has its own masonry seams.
                img=img.crop((699,20,1343,1002))
            img=img.convert("RGB" if rgb else "L").resize(size, Image.Resampling.LANCZOS)
            return np.array(img,dtype=np.float32)/255
    albedo=channel("Diffuse",True)
    ao=channel("AO")
    albedo*=np.clip((ao/np.mean(ao))**.31,.57,1.1)[:,:,None]
    # Normal.xy can be reconstructed with z>0. Scale the variation for JPEG
    # and use the final channel for measured roughness, normalized per asset.
    normal=channel("nor_gl",True)[:,:,:2]
    rough=channel("Rough")
    rough_mean=rough.mean()
    rough_scale=max(0.10,min(.61,6*rough.std()))
    vscale={"stone":2.21,"cement":1.41,"grass":.89}.get(slot,1.18)
    data=np.empty_like(albedo)
    data[:,:,:2]=.50+(normal-.5)*vscale
    data[:,:,2]=.50+(rough-rough_mean)/rough_scale
    diffuse=store_image(albedo,88,2)
    pbr=store_image(data,89,0)
    linear=np.where(albedo<.04045,albedo/12.92, ((albedo+.055)/1.055)**2.4)
    mean=linear.mean(axis=(0,1),dtype=np.float64)
    print(slot,linear.shape,mean.round(4),round((len(diffuse)+len(pbr))/1048576,2), "MiB")
    return dict(diff=diffuse,physical=pbr,avg=mean.round(5).tolist(),
                decode=[round(2/vscale,5),round(float(rough_scale),5),round(float(rough_mean),5)])


if __name__ == "__main__":
    target=ROOT.parent/"surfaces-data.js"
    package={key:pack(key,name) for key,name in ASSETS.items()}
    target.write_text("// Poly Haven, CC0. See surfaces.md for asset credits.\n"+
                      "const SBU_SURFACES="+json.dumps(package,separators=(',',':'))+";\n",
                      encoding="utf-8")
