import subprocess, sys
from pathlib import Path
ff = next(Path('.tools/imageio_ffmpeg/binaries').glob('*.exe'))
p=sys.argv[1]
v=p=='vertical'
frames='24.95 25.01 27.46 27.51 29.96 30.01 32.46 32.51 34.95 39.95 40.01 42.45 42.51 44.96 45.01 49.95 50.01 51 52.458 52.51 54.96' if 'edges' in sys.argv else '1.5 4 7 12 16 19.9 22 26 28.5 31.5 34 37 41 44 47 51 54 57'
args=[ff,'-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-i','-','-vf','scale=198:352,tile=7x3' if v else 'scale=352:198,tile=3x7','-frames:v','1','-q:v','2',p+'-proof.jpg']
subprocess.run(args, input=b''.join(Path(p+i+'.jpg').read_bytes() for i in frames.split()),check=True)
