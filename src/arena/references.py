"""Fetch local visual calibration imagery. No imagery is used as a model texture.

Run from project root with a Python containing pyproj and requests.
Keep the file cache under arena/reference out of distributions.
"""
import pathlib
import requests
from pyproj import Transformer

out = pathlib.Path(__file__).resolve().parent / "reference"
out.mkdir(exist_ok=True)
tx = Transformer.from_crs(4326, 3857, always_xy=True)
service = "https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer"


def fetch(name, url, **kwargs):
    f = out / (name + ".jpg")
    if f.exists():
        return
    response = requests.get(url, timeout=60, **kwargs)
    response.raise_for_status()
    print(name, len(response.content), response.url, flush=True)
    if response.content[:2] != b"\xff\xd8":
        raise ValueError(response.content[:150])
    f.write_bytes(response.content)
    f.with_suffix(".url").write_text(response.url, encoding="utf-8")


def ortho(name, x, z, r, side):
    west, north = tx.transform(-73.123 + (x-r)/84230, 40.915 - (z-r)/111055)
    east, south = tx.transform(-73.123 + (x+r)/84230, 40.915 - (z+r)/111055)
    fetch(name, service + "/export", params=dict(
        bbox=f"{west},{south},{east},{north}", bboxSR=3857, imageSR=3857,
        size=f"{side},{side}", format="jpg", f="image", adjustAspectRatio="false"))


if __name__ == "__main__":
    metadata = requests.get(service, params=dict(f="json"), timeout=30)
    metadata.raise_for_status()
    print("NYS", metadata.text[:200])
    ortho("stadium", -109.4775, -431.255, 125, 2500)
    ortho("athletics", -171, -554, 332, 3320)
    base = "https://www.stonybrook.edu/commcms/conference-event-services/_images/"
    fetch("sbu-drone", base + "hero/athleticfields240502-drone-002.jpg")
    fetch("sbu-field", base + "site/lavallestadium-field.JPG")
    contractor = "https://images.squarespace-cdn.com/content/v1/56bb7ded37013b74a515b17d/"
    for key, url in {
        "sbu-entrance": base + "site/lavallestadium-entrance.JPG",
        "sbu-stands": "https://renaissance.stonybrookmedicine.edu/sites/default/files/stadium.JPG",
        "north007": contractor + "1659033731181-9ZD9NM2IWRFP161MZCM2/12556.002.007.JPG",
        "north009": contractor + "1659033730667-IM60IW7YFK542KKG5VE8/12556.002.009.JPG",
        "press": "https://stadiumsandarenas.files.wordpress.com/2015/09/3927.jpg?w=2048",
        "sideline": "https://stadiumsandarenas.files.wordpress.com/2015/09/3942.jpg?w=2048"
    }.items():
        try:
            fetch(key, url)
        except (ValueError, requests.RequestException) as e:
            print(key, e)
