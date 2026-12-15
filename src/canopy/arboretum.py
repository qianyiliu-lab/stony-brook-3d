"""Compare the university walking-tour labels to *existing* survey samples.

This optional check retrieves the public walking-tour KML linked from
https://www.stonybrook.edu/arboretum/walking-tour.html. No map tiles, images,
descriptions or coordinates are saved. The KML is not a rendering dependency.
Distances are diagnostics, not claims of reliably identified individual stems.
"""
from pathlib import Path
import json
import math
from xml.etree import ElementTree as XML
import requests

workspace = Path(__file__).resolve().parent.parent
tour = 'https://www.google.com/maps/d/kml?mid=1lovMv8HOtHldJKXhVLMmgomICC6naGc&forcekml=1'

def labels():
    res = requests.get(tour,timeout=(12,30))
    res.raise_for_status()
    if len(res.content)>500000 or b'<!DOCTYPE' in res.content or b'<!ENTITY' in res.content:
        raise ValueError('Unexpected KML')
    kml = XML.fromstring(res.content)
    for item in kml.findall('.//{*}Placemark'):
        position = item.findtext('{*}Point/{*}coordinates','').strip()
        if not position:
            continue
        name = ' '.join(item.findtext('{*}name','').split())
        if 'garden' in name.lower():
            continue
        lon, lat = map(float,position.split(',')[:2])
        # Same project-local convention as base.py, East X and South Z.
        x,z = (lon+73.123)*84230,(40.915-lat)*111055
        yield name,x,z

def compare():
    data = json.loads((workspace/'campus.json').read_text('utf8'))
    season = json.loads((workspace/'woodland/art/season.json').read_text('utf8'))
    survey = data['measuredGrove'] + season['surveyPatches']
    anchors = {(x,z):kind for x,z,kind,*_ in season['anchors']}
    distances = []
    print('Tour label                      Survey ID    first     next     height    habit      anchor')
    for name,x,z in labels():
        if not (-1800<x<2100 and -2100<z<1850):
            raise ValueError('Outside campus')
        def distance(i):
            return math.hypot(survey[i][0]-x,survey[i][1]-z)
        first, second = sorted(range(len(survey)),key=distance)[:2]
        s = survey[first]
        distances.append(distance(first))
        print(f'{name[:31]:<31} {first:4d}       {distance(first):5.2f} m  {distance(second):5.2f} m   '
              f'{s[2]:4.1f} m    {s[6]:<9}  {anchors.get(tuple(s[:2]),"-")}')
    print('Tour trees',len(distances),'survey',len(survey))
    for limit in (1,2,3,5,8):
        print('Within',limit,'m',sum(d<=limit for d in distances))

if __name__=='__main__':
    compare()

