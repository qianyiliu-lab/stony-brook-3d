param([string]$Encoder='')
$ErrorActionPreference='Stop'
if($Encoder){$ff=$Encoder}
elseif(Test-Path -LiteralPath (Join-Path $PSScriptRoot '../../.tools/imageio_ffmpeg/binaries')){
    $ff=(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot '../../.tools/imageio_ffmpeg/binaries') -Filter '*.exe' | Select-Object -First 1).FullName
}
if(!$ff){$ff=(Get-Command -Name 'ffmpeg' -ErrorAction Stop).Source}
foreach($Run in @('entryA','entryHD')){
    $quality=if($Run -eq 'entryA'){92}else{88}
    $directory=Join-Path $PSScriptRoot ('_work/'+$Run+'/radiance')
    $probes=Get-Content -LiteralPath (Join-Path $directory 'probes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach($probe in $probes){
        $name=$probe.name
        if($name -notmatch '^[a-z]+$'){throw "Invalid probe name"}
        $inputFile=Join-Path $directory ($name+'.rgb565')
        $outputFile=Join-Path $directory ($name+'.webp')
        $extent=('{0}x{1}' -f $probe.w,($probe.w/2))
        & $ff -loglevel error -y -threads 1 -filter_threads 1 -f rawvideo -pixel_format rgb565be -video_size $extent -i $inputFile -frames:v 1 -pix_fmt bgra -c:v libwebp -lossless 0 -quality $quality -compression_level 5 -threads 1 $outputFile
        if($LASTEXITCODE){throw "Unable to encode $name"}
        Get-Item -LiteralPath $outputFile | Select-Object Name,Length
    }
    if($Run -eq 'entryHD'){
        $inputFile=Join-Path $directory 'southhall.rgb565'
        $outputFile=Join-Path $directory 'southhallSmall.webp'
        & $ff -loglevel error -y -threads 1 -filter_threads 1 -f rawvideo -pixel_format rgb565be -video_size 768x384 -i $inputFile -frames:v 1 -vf 'scale=256:128:flags=lanczos' -pix_fmt bgra -c:v libwebp -lossless 0 -quality 89 -compression_level 5 -threads 1 $outputFile
        if($LASTEXITCODE){throw "Unable to encode mobile south hall"}
    }
}
