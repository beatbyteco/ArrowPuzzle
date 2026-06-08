Add-Type -AssemblyName System.Drawing
$i = [System.Drawing.Image]::FromFile("d:\yandex\Arrow_puzzle\assets\game_icon_512.png")
Write-Host "Resized Icon: $($i.Width) x $($i.Height) px"
$i.Dispose()

$c = [System.Drawing.Image]::FromFile("d:\yandex\Arrow_puzzle\assets\promo_cover_800x470.png")
Write-Host "Resized Cover: $($c.Width) x $($c.Height) px"
$c.Dispose()
