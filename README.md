# VFX Color Scheme Lab

A static GitHub Pages tool for VFX reference color work.

Recommended project Pages URL:

https://Lyuflora.github.io/vfx-color-scheme-lab/

Publish this as a project repository, not as `Lyuflora.github.io`, so it stays separate from the personal portfolio site.

Features:

- Interactive hue wheel and scheme geometry.
- Hex, RGB, HSL, and CMYK color input.
- Complementary, split-complementary, triadic, tetradic, analogous, neutral, monochrome, and VFX ramp palettes.
- Copyable color readouts and generated palette swatches.

## Publish

After GitHub CLI authentication is fixed, create a separate repository and push:

```powershell
gh repo create Lyuflora/vfx-color-scheme-lab --public --source . --remote origin --push
```

In the repository settings, set Pages source to **GitHub Actions** if GitHub does not enable it automatically.
