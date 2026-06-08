Add-Type -AssemblyName System.Drawing

function Resize-Image {
    param (
        [string]$InputPath,
        [string]$OutputPath,
        [int]$Width,
        [int]$Height
    )
    Write-Host "Resizing $InputPath to $Width x $Height..."
    
    # Load the image
    $img = [System.Drawing.Image]::FromFile($InputPath)
    
    # Create the new bitmap with target size
    $bmp = New-Object System.Drawing.Bitmap($Width, $Height)
    
    # Draw and scale the image onto the new bitmap
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    
    $g.DrawImage($img, 0, 0, $Width, $Height)
    
    # Save the output
    $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    
    # Cleanup resources
    $g.Dispose()
    $bmp.Dispose()
    $img.Dispose()
    Write-Host "Saved resized image to $OutputPath"
}

# Source images
$iconSrc = "C:\Users\mayaz\.gemini\antigravity-ide\brain\2eea0bb0-11e3-4821-860f-8bd60f0f0c85\game_icon_512_1780857827349.png"
$coverSrc = "C:\Users\mayaz\.gemini\antigravity-ide\brain\2eea0bb0-11e3-4821-860f-8bd60f0f0c85\promo_cover_800_470_1780857842841.png"

# Target destinations in assets
$iconDest = "d:\yandex\Arrow_puzzle\assets\game_icon_512.png"
$coverDest = "d:\yandex\Arrow_puzzle\assets\promo_cover_800x470.png"

# Execute resizing
Resize-Image -InputPath $iconSrc -OutputPath $iconDest -Width 512 -Height 512
Resize-Image -InputPath $coverSrc -OutputPath $coverDest -Width 800 -Height 470
