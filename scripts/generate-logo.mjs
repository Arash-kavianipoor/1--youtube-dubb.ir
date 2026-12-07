import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

// High-resolution SVG representation of the new YouTube-Dubb.ir logo
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1000" width="1500" height="1000">
  <defs>
    <!-- Background Gradient -->
    <radialGradient id="bgGlow" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#0e0f14" />
      <stop offset="60%" stop-color="#050507" />
      <stop offset="100%" stop-color="#000000" />
    </radialGradient>

    <!-- YouTube Red 3D Button Gradients -->
    <linearGradient id="ytRed3D" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#FF3333" />
      <stop offset="35%" stop-color="#E60000" />
      <stop offset="85%" stop-color="#990000" />
      <stop offset="100%" stop-color="#660000" />
    </linearGradient>

    <linearGradient id="ytBevelGlow" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.8" />
      <stop offset="15%" stop-color="#FF6666" stop-opacity="0.4" />
      <stop offset="100%" stop-color="#FF0000" stop-opacity="0" />
    </linearGradient>

    <linearGradient id="orbitRed" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF4D4D" />
      <stop offset="40%" stop-color="#E60000" />
      <stop offset="80%" stop-color="#800000" />
      <stop offset="100%" stop-color="#330000" />
    </linearGradient>

    <linearGradient id="orbitGlow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.9" />
      <stop offset="50%" stop-color="#FF6666" stop-opacity="0.6" />
      <stop offset="100%" stop-color="#FF0000" stop-opacity="0.1" />
    </linearGradient>

    <!-- Chrome / Silver Face Silhouette Gradients -->
    <linearGradient id="chromeFace" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="25%" stop-color="#F3F4F6" />
      <stop offset="60%" stop-color="#D1D5DB" />
      <stop offset="85%" stop-color="#9CA3AF" />
      <stop offset="100%" stop-color="#4B5563" />
    </linearGradient>

    <linearGradient id="chromeShine" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.9" />
      <stop offset="50%" stop-color="#E5E7EB" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#6B7280" stop-opacity="0.2" />
    </linearGradient>

    <!-- Keycap Gradients -->
    <linearGradient id="keycapBg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#2a3245" />
      <stop offset="100%" stop-color="#141822" />
    </linearGradient>
    <linearGradient id="keycapBorder" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#637394" />
      <stop offset="100%" stop-color="#242c3d" />
    </linearGradient>

    <!-- 3D Text Gradients -->
    <linearGradient id="textWhite3D" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="65%" stop-color="#EDEDED" />
      <stop offset="100%" stop-color="#D1D5DB" />
    </linearGradient>

    <linearGradient id="textRed3D" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FF3333" />
      <stop offset="50%" stop-color="#E60000" />
      <stop offset="100%" stop-color="#B30000" />
    </linearGradient>

    <linearGradient id="textBevel" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.8" />
      <stop offset="40%" stop-color="#FFFFFF" stop-opacity="0.1" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.6" />
    </linearGradient>

    <!-- Drop Shadows -->
    <filter id="shadow3D" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#000000" flood-opacity="0.9" />
    </filter>
    <filter id="glowRed" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="0" stdDeviation="18" flood-color="#E60000" flood-opacity="0.6" />
    </filter>
  </defs>

  <!-- Background -->
  <rect width="1500" height="1000" fill="url(#bgGlow)" />

  <!-- ========================================== -->
  <!-- 1. TRANSLATION KEYS (TOP LEFT)             -->
  <!-- ========================================== -->
  <g transform="translate(180, 140)">
    <!-- Keycap "A" (lower left) -->
    <g transform="translate(10, 110) rotate(-16)">
      <!-- 3D Shadow -->
      <rect x="0" y="8" width="130" height="130" rx="30" fill="#090c12" />
      <!-- Base Keycap -->
      <rect x="0" y="0" width="130" height="130" rx="30" fill="url(#keycapBg)" stroke="url(#keycapBorder)" stroke-width="4" filter="url(#shadow3D)" />
      <!-- Keycap Bevel / Inner Groove -->
      <rect x="12" y="12" width="106" height="106" rx="20" fill="none" stroke="#3d4963" stroke-width="2" opacity="0.6" />
      <!-- Letter "A" -->
      <text x="65" y="86" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="72" font-weight="900" fill="#FFFFFF" letter-spacing="-1">
        A
      </text>
    </g>

    <!-- Keycap "あ" (upper right) -->
    <g transform="translate(150, 10) rotate(-10)">
      <!-- 3D Shadow -->
      <rect x="0" y="8" width="130" height="130" rx="30" fill="#090c12" />
      <!-- Base Keycap -->
      <rect x="0" y="0" width="130" height="130" rx="30" fill="url(#keycapBg)" stroke="url(#keycapBorder)" stroke-width="4" filter="url(#shadow3D)" />
      <!-- Keycap Bevel / Inner Groove -->
      <rect x="12" y="12" width="106" height="106" rx="20" fill="none" stroke="#3d4963" stroke-width="2" opacity="0.6" />
      <!-- Japanese Character "あ" -->
      <text x="65" y="84" text-anchor="middle" font-family="'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', sans-serif" font-size="64" font-weight="900" fill="#FFFFFF">
        あ
      </text>
    </g>

    <!-- Curved Translation Arrow connecting A -> あ -->
    <path d="M 125,240 C 145,260 185,255 210,230 C 235,205 250,170 255,145" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" />
    <polygon points="255,130 270,165 240,160" fill="#FFFFFF" />
  </g>

  <!-- ========================================== -->
  <!-- 2. CENTRAL EMBLEM: YOUTUBE 3D & ORBIT      -->
  <!-- ========================================== -->
  <g transform="translate(710, 310)">
    <!-- Back Outer Orbit Ring -->
    <path d="M -340,110 C -410,-40 -260,-210 20,-240 C 290,-270 470,-170 480,-50 C 490,60 380,180 180,225"
          fill="none" stroke="url(#orbitRed)" stroke-width="50" stroke-linecap="round" opacity="0.75" />

    <!-- YouTube 3D Red Play Button (tilted 3D plate) -->
    <g transform="translate(-180, -180) rotate(-6)">
      <!-- 3D Bevel Extrude Layer 2 -->
      <rect x="-10" y="14" width="410" height="280" rx="80" fill="#4d0000" />
      <!-- 3D Bevel Extrude Layer 1 -->
      <rect x="-5" y="8" width="410" height="280" rx="80" fill="#800000" />
      <!-- Main Red Front Face with Gloss -->
      <rect x="0" y="0" width="410" height="280" rx="80" fill="url(#ytRed3D)" filter="url(#glowRed)" />
      <!-- Specular Highlight Curve on Top -->
      <path d="M 40,30 C 120,8 290,8 370,30 C 390,36 398,54 395,75 C 340,110 220,135 15,90 C 12,65 20,40 40,30 Z"
            fill="url(#ytBevelGlow)" opacity="0.7" />

      <!-- Center White Play Triangle -->
      <g filter="url(#shadow3D)">
        <polygon points="170,85 285,140 170,195" fill="#FFFFFF" />
      </g>
    </g>

    <!-- Front 3D Orbit Swoosh Sweep -->
    <path d="M -380,80 C -420,180 -270,250 -40,240 C 210,230 420,130 460,-10 C 470,-45 450,-70 410,-80 C 370,-90 320,-70 290,-40 C 230,20 80,120 -80,120 C -220,120 -330,20 -355,-30"
          fill="url(#orbitRed)" stroke="url(#orbitGlow)" stroke-width="4" filter="url(#shadow3D)" />

    <!-- ========================================== -->
    <!-- 3. HUMAN PROFILE SILHOUETTE (SPEAKING)     -->
    <!-- ========================================== -->
    <g transform="translate(140, -145)">
      <!-- Head / Face Profile Silhouette in Metallic Chrome -->
      <path d="M 60,-30
               C 120,-10 160,50 170,90
               C 178,125 160,140 145,150
               C 130,160 140,175 160,185
               L 185,190
               C 200,193 205,200 195,208
               L 155,230
               C 150,235 155,245 165,248
               C 180,252 185,260 180,270
               C 170,290 140,305 100,315
               C 70,322 45,340 30,370
               C 20,390 10,420 0,440
               C -25,410 -65,370 -90,320
               C -115,270 -120,210 -105,150
               C -85,70 -15,0 60,-30 Z"
            fill="url(#chromeFace)" stroke="url(#chromeShine)" stroke-width="3" filter="url(#shadow3D)" />

      <!-- Inner Shadow & Ear Contour on Head -->
      <path d="M 60,130 C 55,110 35,95 15,105 C 0,115 -5,140 5,160 C 15,180 40,185 50,170"
            fill="none" stroke="#9CA3AF" stroke-width="5" stroke-linecap="round" opacity="0.6" />
    </g>

    <!-- ========================================== -->
    <!-- 4. BROADCAST MICROPHONE & SOUND WAVES      -->
    <!-- ========================================== -->
    <g transform="translate(370, 80)">
      <!-- Radio Microphone Body -->
      <g filter="url(#shadow3D)">
        <!-- Capsule Head -->
        <rect x="-35" y="-60" width="70" height="110" rx="35" fill="url(#chromeFace)" stroke="#FFFFFF" stroke-width="4" />
        <!-- Horizontal Grille Slots -->
        <line x1="-25" y1="-25" x2="25" y2="-25" stroke="#374151" stroke-width="5" stroke-linecap="round" />
        <line x1="-28" y1="-5" x2="28" y2="-5" stroke="#374151" stroke-width="5" stroke-linecap="round" />
        <line x1="-25" y1="15" x2="25" y2="15" stroke="#374151" stroke-width="5" stroke-linecap="round" />
        <line x1="-20" y1="35" x2="20" y2="35" stroke="#374151" stroke-width="5" stroke-linecap="round" />

        <!-- U-Shaped Metal Mount Bracket -->
        <path d="M -48,-10 L -48,45 C -48,80 48,80 48,45 L 48,-10"
              fill="none" stroke="#E5E7EB" stroke-width="9" stroke-linecap="round" />
        <!-- Center Stand Base Neck -->
        <line x1="0" y1="78" x2="0" y2="125" stroke="#D1D5DB" stroke-width="12" stroke-linecap="round" />
        <line x1="-30" y1="125" x2="30" y2="125" stroke="#E5E7EB" stroke-width="10" stroke-linecap="round" />
      </g>

      <!-- 3 Radiating Red Sound Waves -->
      <!-- Wave 1 (Inner) -->
      <path d="M 65,-25 C 85,-5 85,35 65,55"
            fill="none" stroke="#FF1E27" stroke-width="12" stroke-linecap="round" filter="url(#glowRed)" />
      <!-- Wave 2 (Middle) -->
      <path d="M 95,-50 C 130,-15 130,65 95,100"
            fill="none" stroke="#FF1E27" stroke-width="14" stroke-linecap="round" filter="url(#glowRed)" />
      <!-- Wave 3 (Outer) -->
      <path d="M 125,-75 C 175,-25 175,95 125,145"
            fill="none" stroke="#FF1E27" stroke-width="16" stroke-linecap="round" filter="url(#glowRed)" />
    </g>
  </g>

  <!-- ========================================== -->
  <!-- 5. 3D MAIN BRAND TITLE: YouTube-Dubb.ir    -->
  <!-- ========================================== -->
  <g transform="translate(750, 720)">
    <!-- 3D Shadow / Extrusion under text -->
    <text text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" font-size="135" font-weight="900" letter-spacing="-3">
      <!-- Dark 3D Base offset -->
      <tspan x="-260" dy="16" fill="#05070a">YouTube-</tspan>
      <tspan dx="0" fill="#4d0000">Dubb</tspan>
      <tspan dx="0" fill="#05070a">.ir</tspan>
    </text>

    <!-- 3D Middle Extrude Step -->
    <text text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" font-size="135" font-weight="900" letter-spacing="-3">
      <tspan x="-260" dy="8" fill="#1b212e">YouTube-</tspan>
      <tspan dx="0" fill="#800000">Dubb</tspan>
      <tspan dx="0" fill="#1b212e">.ir</tspan>
    </text>

    <!-- Front Facing Face with Gloss & Bevel -->
    <text text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" font-size="135" font-weight="900" letter-spacing="-3" filter="url(#shadow3D)">
      <!-- YouTube- (White with chrome rim) -->
      <tspan x="-260" dy="0" fill="url(#textWhite3D)" stroke="#FFFFFF" stroke-width="2">YouTube-</tspan>
      <!-- Dubb (Vibrant glossy 3D Red) -->
      <tspan dx="0" fill="url(#textRed3D)" stroke="#FF4D4D" stroke-width="2" filter="url(#glowRed)">Dubb</tspan>
      <!-- .ir (White with chrome rim) -->
      <tspan dx="0" fill="url(#textWhite3D)" stroke="#FFFFFF" stroke-width="2">.ir</tspan>
    </text>
  </g>

  <!-- ========================================== -->
  <!-- 6. PERSIAN SUBTITLE & CAPSULE ACCENTS      -->
  <!-- ========================================== -->
  <g transform="translate(750, 830)">
    <!-- Left Red Capsule Pill -->
    <rect x="-620" y="-12" width="160" height="24" rx="12" fill="#E60000" filter="url(#glowRed)" />
    <!-- Right Red Capsule Pill -->
    <rect x="460" y="-12" width="160" height="24" rx="12" fill="#E60000" filter="url(#glowRed)" />

    <!-- Persian Typography: دوبله حرفه‌ای و جذابانه ویدیوهای یوتیوب -->
    <text x="0" y="10" text-anchor="middle"
          font-family="'Vazirmatn', 'Tahoma', 'Segoe UI', sans-serif"
          font-size="44" font-weight="800"
          fill="#FFFFFF"
          stroke="#000000" stroke-width="4" paint-order="stroke fill"
          letter-spacing="0">
      دوبله حرفه‌ای و جذابانه ویدیوهای یوتیوب
    </text>
  </g>
</svg>`;

async function main() {
  console.log('🚀 Generating new logo assets from vector master...');

  const outDir = path.resolve('public');
  const rootDir = path.resolve('.');

  // 1. Write the master SVG
  const svgPath = path.join(outDir, 'logo.svg');
  fs.writeFileSync(svgPath, svgContent, 'utf-8');
  console.log('✅ Wrote public/logo.svg');

  // 2. Render Full High-Resolution Logo WebP (1500x1000)
  const logoBuffer = Buffer.from(svgContent);
  await sharp(logoBuffer)
    .webp({ quality: 95, effort: 6 })
    .toFile(path.join(outDir, 'logo.webp'));
  console.log('✅ Generated public/logo.webp');

  // Copy to root logo.webp and file artifact name
  fs.copyFileSync(path.join(outDir, 'logo.webp'), path.join(rootDir, 'logo.webp'));
  fs.copyFileSync(path.join(outDir, 'logo.webp'), path.join(rootDir, 'file_0000000089188210b9c09245db975b30.webp'));
  fs.copyFileSync(path.join(outDir, 'logo.webp'), path.join(outDir, 'file_0000000089188210b9c09245db975b30.webp'));
  console.log('✅ Updated root logo.webp and file_0000000089188210b9c09245db975b30.webp');

  // 3. Render Square Favicon WebP (512x512) centered on the icon
  // Crop center-focused area (around YouTube + Face + Mic)
  await sharp(logoBuffer)
    .resize(512, 512, { fit: 'contain', background: '#000000' })
    .webp({ quality: 92 })
    .toFile(path.join(outDir, 'favicon.webp'));
  console.log('✅ Generated public/favicon.webp (512x512)');

  // 4. Render Favicon PNG (512x512)
  await sharp(logoBuffer)
    .resize(512, 512, { fit: 'contain', background: '#000000' })
    .png({ quality: 95 })
    .toFile(path.join(outDir, 'favicon.png'));
  console.log('✅ Generated public/favicon.png (512x512)');

  console.log('🎉 All logo assets created successfully!');
}

main().catch(err => {
  console.error('Error generating logo:', err);
  process.exit(1);
});
