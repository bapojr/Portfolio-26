# Shared footer

Include the site workspace and typography styles, then link `footer.css` and load `footer.js` as a module. Place `<footer id="contact"><portfolio-footer></portfolio-footer></footer>` after the main content, including any next-project navigation. Paths for icons and the optional physics module resolve from this directory. Use the site root as the base for relative résumé paths in `../site-config.js`. Unconfigured destinations are omitted.

The tool registry in `tools.js` controls each size, drop position and angle. The reduced-motion layout uses the same artwork without loading the engine.

## Local assets

- [Matter.js 0.20.0](https://github.com/liabru/matter-js/tree/0.20.0) from the npm distribution, with its UMD wrapper replaced by an ES module export. See vendor/matter-LICENSE.txt.
- [SVGL](https://svgl.app/) for [Figma](https://svgl.app/library/figma.svg), [ChatGPT](https://svgl.app/library/openai.svg) and [GitHub](https://svgl.app/library/github_light.svg). See icons/svgl-license.txt.
- [FigJam](https://www.figma.com/figjam/) from the official product navigation.
- [Codex](https://github.com/lobehub/lobe-icons) from @lobehub/icons-static-svg, icons/codex-color.svg. See icons/lobe-license.txt.
