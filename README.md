# Allura Ventures Creative Studio – Bulk 2000

100% browser-based, offline-capable, zero-cost (**৳0**) creative design studio, bulk image processing engine, quality checker, 7-state approval workflow, and ZIP/PC folder export workbench with a **target capacity of up to 2,000 files per batch** (subject to device CPU, RAM, and browser heap limits).

---

## Verified Zero-Cost Open-Source Stack (৳0 Budget)

Every runtime library is verified free, open-source, and commercial-use permissive with **zero paid APIs, keys, cloud databases, or subscriptions**:

| Package / Browser API | License | Commercial Use | Role in Studio |
|---|---|---|---|
| **React 19** (`react`, `react-dom`) | MIT | Yes | Modular 19-view UI & state management |
| **Vite 8** + **TypeScript** | MIT / Apache-2.0 | Yes | Static SPA bundler & strict type safety |
| **Tailwind CSS v4** | MIT | Yes | Responsive utility styling |
| **Pica v10** (`pica`) | MIT | Yes | High-precision Lanczos3 canvas downscaling/resizing |
| **JSZip v3** (`jszip`) | MIT / GPLv3 | Yes | In-browser ZIP unpacking & safe multi-file ZIP exports |
| **Lucide Icons** (`lucide-react`) | ISC | Yes | Crisp UI iconography |
| **Web Workers + OffscreenCanvas** | Web Standard | Yes | Parallel worker-pool image rendering without blocking UI |
| **IndexedDB + WebCrypto SHA-256** | Web Standard | Yes | Local binary original/processed persistence & deduplication |
| **Service Worker + Web App Manifest** | Web Standard | Yes | Offline-first shell caching for built deployments (`public/sw.js`) |

---

## Implemented Creative Studio Modules (19 Views)

1. **Dashboard Overview**: Live 10-KPI telemetry (Projects, Uploaded Files `/ 2000`, Generated Designs, Completed/Processing/Failed Jobs, Pending Approvals, Approved Designs, Downloads, Recent Activities), 9 Studio Wing cards, local engine diagnostics.
2. **Website Design Studio**: **600 functional templates** across 12 website banner categories (50 per category).
3. **Social Media Studio**: **120 templates** (Facebook, Instagram, LinkedIn, YouTube, Pinterest, Reels, Custom).
4. **Branding & Corporate Studio**: **100 templates** (Logo, Brand Identity, Business Card, Letterhead, Packaging, Label, Presentation, Guideline).
5. **Product Image Studio**: **80 templates** (Feature Graphics, Comparisons, Lifestyle Creatives, Catalogue Cards).
6. **Template Selection Studio**: Search, Wing/Category/Style/Color/Ratio/Device filters, multi-select, duplicate (non-destructive), favorite toggle, approved-template reuse, and local bilingual Bengali + English design recommendations.
7. **Background Library**: 15 collections (140+ presets), live HEX/RGB gradient & pattern builder, and custom backdrop upload.
8. **Brand Asset Library**: 9 pre-configured brand profiles, logo upload, color palette, typography, and watermark placement.
9. **Custom Dimension & Processing Engine**: Unlimited Custom Width × Height, live ratio & orientation calculator, `1K/2K/4K` scaling, DPI, Safe Area %, Outer Margin, saved measurement presets, 12 Website presets, and 17+ PDF Marketplace presets.
10. **Bulk Design Generator**: Multi-category quantity planner & Responsive Layout Recomposer (`Desktop`, `Laptop`, `Tablet`, `Mobile Portrait/Landscape`, `Square`).
11. **Custom Design Editor**: Interactive canvas layer editor with non-destructive Duplicate-on-Edit, Flip X/Y, Shadow, White-Backdrop removal threshold, and Text line-height controls.
12. **File Upload Manager (Target Bulk 2000)**: Drag-and-drop, Folder upload (`webkitdirectory`), ZIP extraction, Magic-Byte signature inspection, duplicate detection, inline rename/replace, and 2,000-file stress fixture loader with configurable batch caps (`50`, `100`, `250`, `500`, `2000`).
13. **Quality Checker**: 12-point technical + heuristic pixel verification + manual sign-off.
14. **Approval Management**: 7-state lifecycle (`Draft → Submitted → Under Review → Approved / Revision Requested / Rejected / Duplicate`), version snapshots & restore, and duplicate image approval gates.
15. **Download Center**: QC/category/device filters, custom naming conventions, **Save All to PC Folder** (Chromium File System Access API), Auto-Chunked Safe ZIP export, and CSV report.
16. **Project Management & Recovery Checkpoints**: Live IndexedDB persistence + full workspace `.json` backup export & import recovery.
17. **Processing History**: Persistent job execution log.
18. **Employee Activity Log**: Role-attributed audit trail.
19. **Settings & Permissions**: 6-role RBAC (`Admin`, `Designer`, `Editor`, `Reviewer`, `Approver`, `Viewer`), **বাংলা + EN** bilingual switcher, and ৳0 local policy disclosure.

---

## Recovery Checkpoints & Original File Protection

- Original uploaded blobs are stored untouched inside IndexedDB `originals` (`STORE_ORIGINALS`), isolated from processed blobs (`STORE_PROCESSED`).
- Built-in templates (900+) are immutable; editing a built-in clones it as a custom duplicate first.
- Full workspace metadata, custom templates, custom backgrounds, dimensions, brand profiles, approvals, and project logs auto-save to IndexedDB `project_state` (`STORE_STATE`) and can be exported/imported anytime via **Projects → Export JSON Backup**.

---

## Honest Browser & Format Limitations

- **Proprietary Vector/CAD/RAW Formats (`.psd`, `.ai`, `.eps`, `.cdr`, `.raw`, `.cr2`, `.nef`, `.arw`) & `.rar` / `.7z`**: Standard Web Canvas APIs cannot decode proprietary Adobe/Corel binaries or closed archive formats on-device without a paid/native desktop binary. The studio detects these accurately via magic-byte headers and warns operators cleanly (`External App` tier).
- **AVIF Output Encoding**: Dependent on browser codec support; automatically falls back to `WebP` where unsupported.
- **High-Volume Target Capacity (Up to 2,000 Images/Batch)**: 2,000 files is a **target upper cap**, not guaranteed on low-RAM devices. Actual throughput and stability depend on CPU cores, browser JS heap quota, IndexedDB disk quota, and output dimensions. Adaptive micro-chunking, memory telemetry, pause/resume, and browser-refresh checkpoint recovery reduce memory pressure.

## Verified Real-File Benchmark Results (`1024×1024` JPG, Headless Chromium)

Tested on a 2-CPU-core / 4,096 MB RAM Linux container (0 MB swap) using unique real PNG inputs (`160×160`) scaled to `1024×1024` JPG in `single-preset` (`1K`) mode with clean IndexedDB sessions per tier and `0` console errors:

| Batch Tier | Upload Time | Processing Time | Chunks / Completed / Failed | Peak JS Heap | Pressure | Container RAM Post-Run | ZIP Export Time | Export ZIP Size & Integrity |
|---|---|---|---|---|---|---|---|---|
| **100 files** *(post-ZIP opt.)* | `4,281 ms` | `32.9s` | `2/2` · `100/100 ok` · `0` failed | `51.0 MB` | `LOW` | `650 / 4,096 MB` | `7.6s` | `2.49 MB` (`2,491,836 B`), CRC `OK`, `100` JPG + CSV |
| **250 files** *(pre-ZIP opt.)* | `3,918 ms` | `78.2s` | `7/7` · `250/250 ok` · `0` failed | `42.6 MB` | `LOW` | `741 / 4,096 MB` | — | `6.30 MB` (`6,298,638 B`), CRC `OK`, `250` JPG + CSV |
| **500 files** *(pre-ZIP opt.)* | `6,541 ms` | `150.4s` | `10/10` · `500/500 ok` · `0` failed | `42.6 MB` | `LOW` | `824 / 4,096 MB` | `107.6s` | `12.71 MB` (`12,711,875 B`), CRC `OK`, `500` JPG + CSV |
| **1,000 files** *(post-ZIP opt.)* | — | `274.5s` | `20/20` · `1,000/1,000 ok` · `0` failed | `48.1 MB` | `LOW` | `890 / 4,096 MB` (post-ZIP) | `142.2s` | `25.63 MB` (`25,628,006 B`), CRC `OK`, `1,000` JPG + CSV |
| **2,000 files** *(post-ZIP opt.)* | `29,025 ms` | `498.4s` | `40/40` · `2,000/2,000 ok` · `0` failed | `68.9 MB` | `LOW` | `865 / 4,096 MB` (post-run) / `685 MB` (post-ZIP) | `305.1s` | `51.66 MB` (`51,662,446 B`), CRC `OK`, `2,000` `1024×1024` JPG + CSV |

Additional verified workflow checks on a **250 real-PNG** batch:
- **Pause & Resume**: Paused cleanly at `40 / 250 · 40 ok`, remained idle during pause wait, and resumed with `0` worker errors.
- **Browser Refresh & Recovery**: Reloaded mid-batch (`198 / 250` checkpoint persisted in IndexedDB), displayed the interrupted recovery banner, and resumed remaining `52 / 52` files in `17.2s` without reprocessing completed files.
- **Duplicate Prevention**: Re-triggering `Process (250)` with `Skip Done (250)` enabled skipped all `250` completed items immediately.
- **Code Splitting (`vite build`)**: Entry bundle reduced from `1,114.72 kB` (`296.27 kB` gzip) to **`143.29 kB` (`43.37 kB` gzip)** with 14 lazy route chunks (`6–45 kB`) and separated vendor/catalog chunks (`vendor-react`, `vendor-zip`, `vendor-pica`, `vendor-icons`, `data-studio-catalogs`, `data-website-templates`), producing **zero bundler warnings**.

*Note: Real-world browser performance and maximum batch stability vary with client CPU cores, available RAM, browser storage quota, and target output resolution (`2K`/`4K` or multi-preset suites require substantially more time and memory than `1K` single-preset).*

---

## Local Development & Free Static Deployment

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run build    # outputs offline-ready static site to dist/
```

Deploy `dist/` for ৳0 on **Netlify Drop** (`app.netlify.com/drop`), Cloudflare Pages, Vercel, or GitHub Pages.

