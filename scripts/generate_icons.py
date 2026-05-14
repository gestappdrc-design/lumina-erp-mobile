#!/usr/bin/env python3
"""
Generate Lumina ERP app icon in all required sizes for iOS and Android.
Creates a modern, professional logo: a stylized "L" on a blue gradient background
with subtle design elements.
"""

from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
import json
import math

# Brand color
PRIMARY_BLUE = (37, 99, 235)       # #2563EB
PRIMARY_DARK = (29, 78, 216)       # #1D4ED8
PRIMARY_LIGHT = (59, 130, 246)     # #3B82F6
WHITE = (255, 255, 255)
ACCENT_GLOW = (96, 165, 250)      # #60A5FA

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def create_rounded_rectangle(draw, xy, radius, fill):
    """Draw a rounded rectangle."""
    x0, y0, x1, y1 = xy
    draw.rounded_rectangle(xy, radius=radius, fill=fill)


def create_lumina_icon(size, corner_radius_ratio=0.22, for_adaptive=False):
    """
    Create the Lumina ERP icon at the given size.
    - Clean WHITE background
    - Stylized blue "L" (Lumina blue #2563EB)
    - Subtle blue accent dot
    """
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    corner_radius = int(size * corner_radius_ratio)
    
    # ---- WHITE BACKGROUND ----
    if for_adaptive:
        draw.rectangle([0, 0, size, size], fill=WHITE)
    else:
        create_rounded_rectangle(draw, [0, 0, size - 1, size - 1], corner_radius, WHITE)

    # --- Subtle light border for visibility on white home screens ---
    if not for_adaptive:
        border_overlay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        border_draw = ImageDraw.Draw(border_overlay)
        border_draw.rounded_rectangle(
            [0, 0, size - 1, size - 1],
            radius=corner_radius,
            outline=(200, 210, 230, 60),
            width=max(1, int(size * 0.008))
        )
        img = Image.alpha_composite(img, border_overlay)
        draw = ImageDraw.Draw(img)

    # --- Decorative geometric element (subtle blue arc in background) ---
    arc_size = int(size * 0.9)
    arc_x = int(size * 0.35)
    arc_y = int(size * -0.15)
    arc_overlay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    arc_draw = ImageDraw.Draw(arc_overlay)
    arc_draw.ellipse(
        [arc_x, arc_y, arc_x + arc_size, arc_y + arc_size],
        fill=(37, 99, 235, 8)  # very subtle blue tint
    )
    if not for_adaptive:
        mask2 = Image.new('L', (size, size), 0)
        mask2_draw = ImageDraw.Draw(mask2)
        mask2_draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=corner_radius, fill=255)
        arc_overlay.putalpha(Image.composite(arc_overlay.split()[3], Image.new('L', (size, size), 0), mask2))
    img = Image.alpha_composite(img, arc_overlay)
    draw = ImageDraw.Draw(img)

    # --- Draw the "L" letter in BLUE ---
    l_margin_left = int(size * 0.26)
    l_margin_top = int(size * 0.18)
    l_width = int(size * 0.50)
    l_height = int(size * 0.62)
    l_stroke = int(size * 0.135)
    l_bar_radius = int(l_stroke * 0.4)

    # Vertical bar of L
    vert_x0 = l_margin_left
    vert_y0 = l_margin_top
    vert_x1 = l_margin_left + l_stroke
    vert_y1 = l_margin_top + l_height

    # Horizontal bar of L
    horiz_x0 = l_margin_left
    horiz_y0 = l_margin_top + l_height - l_stroke
    horiz_x1 = l_margin_left + l_width
    horiz_y1 = l_margin_top + l_height

    # Draw L with rounded ends in PRIMARY BLUE
    draw.rounded_rectangle(
        [vert_x0, vert_y0, vert_x1, vert_y1],
        radius=l_bar_radius,
        fill=PRIMARY_BLUE
    )
    draw.rounded_rectangle(
        [horiz_x0, horiz_y0, horiz_x1, horiz_y1],
        radius=l_bar_radius,
        fill=PRIMARY_BLUE
    )
    # Fill corner junction cleanly
    draw.rectangle(
        [vert_x0, horiz_y0, vert_x1, vert_y1],
        fill=PRIMARY_BLUE
    )

    # --- Accent dot (top-right, blue glow) ---
    dot_size = int(size * 0.09)
    dot_x = l_margin_left + l_width - int(size * 0.04)
    dot_y = l_margin_top + int(size * 0.04)
    
    # Glow effect (light blue)
    glow_layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer)
    glow_radius = int(dot_size * 1.8)
    glow_draw.ellipse(
        [dot_x - glow_radius, dot_y - glow_radius,
         dot_x + glow_radius, dot_y + glow_radius],
        fill=(37, 99, 235, 20)
    )
    img = Image.alpha_composite(img, glow_layer)
    draw = ImageDraw.Draw(img)

    # Solid accent dot in lighter blue
    draw.ellipse(
        [dot_x - dot_size // 2, dot_y - dot_size // 2,
         dot_x + dot_size // 2, dot_y + dot_size // 2],
        fill=PRIMARY_LIGHT
    )
    # Inner bright center
    inner = int(dot_size * 0.45)
    draw.ellipse(
        [dot_x - inner // 2, dot_y - inner // 2,
         dot_x + inner // 2, dot_y + inner // 2],
        fill=ACCENT_GLOW
    )

    return img


def create_splash_image(width=1284, height=2778):
    """Create a splash screen image."""
    img = Image.new('RGBA', (width, height), PRIMARY_BLUE)
    draw = ImageDraw.Draw(img)

    # Gradient overlay
    for y in range(height):
        alpha = int(50 * (y / height))
        draw.line([(0, y), (width, y)], fill=(0, 0, 0, alpha))

    # Center icon
    icon_size = int(min(width, height) * 0.25)
    icon = create_lumina_icon(icon_size, corner_radius_ratio=0.22)
    
    x = (width - icon_size) // 2
    y = (height - icon_size) // 2 - int(height * 0.05)
    img.paste(icon, (x, y), icon)
    
    return img


def save_png(img, path):
    """Save image as PNG, converting to RGB if needed for non-transparent formats."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    # Keep RGBA for iOS, flatten for Android
    img.save(path, 'PNG')
    print(f"  ✅ {path} ({img.size[0]}x{img.size[1]})")


def generate_ios_icons():
    """Generate all iOS app icon sizes."""
    print("\n📱 Generating iOS icons...")
    
    ios_dir = os.path.join(BASE_DIR, 'ios', 'LuminaERP', 'Images.xcassets', 'AppIcon.appiconset')
    
    # iOS icon sizes: (size_points, scale, filename)
    ios_sizes = [
        (20, 2, 'icon-20@2x.png'),
        (20, 3, 'icon-20@3x.png'),
        (29, 2, 'icon-29@2x.png'),
        (29, 3, 'icon-29@3x.png'),
        (40, 2, 'icon-40@2x.png'),
        (40, 3, 'icon-40@3x.png'),
        (60, 2, 'icon-60@2x.png'),
        (60, 3, 'icon-60@3x.png'),
        (1024, 1, 'icon-1024.png'),
    ]
    
    for points, scale, filename in ios_sizes:
        px = points * scale
        icon = create_lumina_icon(px, corner_radius_ratio=0.0)  # iOS applies its own mask
        # Flatten to RGB for iOS (no transparency in app icons)
        flat = Image.new('RGB', icon.size, (255, 255, 255))
        flat.paste(icon, mask=icon.split()[3])
        save_png(flat, os.path.join(ios_dir, filename))
    
    # Update Contents.json
    contents = {
        "images": [
            {"idiom": "iphone", "scale": "2x", "size": "20x20", "filename": "icon-20@2x.png"},
            {"idiom": "iphone", "scale": "3x", "size": "20x20", "filename": "icon-20@3x.png"},
            {"idiom": "iphone", "scale": "2x", "size": "29x29", "filename": "icon-29@2x.png"},
            {"idiom": "iphone", "scale": "3x", "size": "29x29", "filename": "icon-29@3x.png"},
            {"idiom": "iphone", "scale": "2x", "size": "40x40", "filename": "icon-40@2x.png"},
            {"idiom": "iphone", "scale": "3x", "size": "40x40", "filename": "icon-40@3x.png"},
            {"idiom": "iphone", "scale": "2x", "size": "60x60", "filename": "icon-60@2x.png"},
            {"idiom": "iphone", "scale": "3x", "size": "60x60", "filename": "icon-60@3x.png"},
            {"idiom": "ios-marketing", "scale": "1x", "size": "1024x1024", "filename": "icon-1024.png"},
        ],
        "info": {"author": "xcode", "version": 1}
    }
    
    contents_path = os.path.join(ios_dir, 'Contents.json')
    with open(contents_path, 'w') as f:
        json.dump(contents, f, indent=2)
    print(f"  ✅ {contents_path}")


def generate_android_icons():
    """Generate all Android app icon sizes."""
    print("\n🤖 Generating Android icons...")
    
    res_dir = os.path.join(BASE_DIR, 'android', 'app', 'src', 'main', 'res')
    
    # Android mipmap sizes: (folder, size_px)
    android_sizes = [
        ('mipmap-mdpi', 48),
        ('mipmap-hdpi', 72),
        ('mipmap-xhdpi', 96),
        ('mipmap-xxhdpi', 144),
        ('mipmap-xxxhdpi', 192),
    ]
    
    for folder, px in android_sizes:
        # Regular icon (with rounded corners)
        icon = create_lumina_icon(px)
        flat = Image.new('RGB', icon.size, (255, 255, 255))
        flat.paste(icon, mask=icon.split()[3])
        save_png(flat, os.path.join(res_dir, folder, 'ic_launcher.png'))
        
        # Round icon
        round_icon = create_lumina_icon(px, corner_radius_ratio=0.5)
        # Create circular mask
        mask = Image.new('L', (px, px), 0)
        mask_draw = ImageDraw.Draw(mask)
        mask_draw.ellipse([0, 0, px - 1, px - 1], fill=255)
        flat_round = Image.new('RGB', (px, px), (255, 255, 255))
        flat_round.paste(round_icon, mask=round_icon.split()[3])
        # Apply circular mask
        result = Image.new('RGBA', (px, px), (0, 0, 0, 0))
        result.paste(flat_round, mask=mask)
        save_png(result, os.path.join(res_dir, folder, 'ic_launcher_round.png'))


def generate_assets():
    """Generate assets for Expo / React Native config."""
    print("\n📦 Generating assets...")
    
    assets_dir = os.path.join(BASE_DIR, 'assets')
    os.makedirs(assets_dir, exist_ok=True)
    
    # icon.png (1024x1024)
    icon = create_lumina_icon(1024)
    flat = Image.new('RGB', icon.size, (255, 255, 255))
    flat.paste(icon, mask=icon.split()[3])
    save_png(flat, os.path.join(assets_dir, 'icon.png'))
    
    # adaptive-icon.png (1024x1024, no rounded corners for adaptive)
    adaptive = create_lumina_icon(1024, for_adaptive=True)
    flat_adaptive = Image.new('RGB', adaptive.size, (255, 255, 255))
    flat_adaptive.paste(adaptive, mask=adaptive.split()[3])
    save_png(flat_adaptive, os.path.join(assets_dir, 'adaptive-icon.png'))
    
    # favicon.png (48x48)
    favicon = create_lumina_icon(48)
    flat_fav = Image.new('RGB', favicon.size, (255, 255, 255))
    flat_fav.paste(favicon, mask=favicon.split()[3])
    save_png(flat_fav, os.path.join(assets_dir, 'favicon.png'))
    
    # splash.png
    splash = create_splash_image()
    flat_splash = Image.new('RGB', splash.size, (255, 255, 255))
    flat_splash.paste(splash, mask=splash.split()[3])
    save_png(flat_splash, os.path.join(assets_dir, 'splash.png'))


if __name__ == '__main__':
    print("🎨 Lumina ERP Icon Generator")
    print("=" * 40)
    generate_ios_icons()
    generate_android_icons()
    generate_assets()
    print("\n✨ All icons generated successfully!")
    print("   Primary color: #2563EB (Lumina Blue)")
    print("   Design: Stylized 'L' with light accent dot")
