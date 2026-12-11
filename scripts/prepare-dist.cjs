const fs = require('fs');
const path = require('path');

const rootPkgPath = path.join(__dirname, '..', 'package.json');
const distPath = path.join(__dirname, '..', 'dist');
const distPkgPath = path.join(distPath, 'package.json');

const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'));

const distPkg = {
  name: rootPkg.name,
  version: rootPkg.version,
  description: rootPkg.description,
  keywords: rootPkg.keywords,
  repository: rootPkg.repository,
  homepage: rootPkg.homepage,
  bugs: rootPkg.bugs,
  author: rootPkg.author,
  main: 'oeb-widgets-graphs.umd.js',
  module: 'oeb-widgets-graphs.es.js',
  exports: {
    '.': {
      import: './oeb-widgets-graphs.es.js',
      require: './oeb-widgets-graphs.umd.js'
    }
  },
  license: rootPkg.license
};

fs.writeFileSync(distPkgPath, JSON.stringify(distPkg, null, 2));

['README.md', 'LICENSE'].forEach(file => {
  const src = path.join(__dirname, '..', file);
  if (fs.existsSync(src)) {
    if (file === 'README.md') {
      const source = fs.readFileSync(src, 'utf8');
      const developmentLink = /^- \[Development\]\(#development\)\r?\n/m;
      const developmentSection = /^## Development\r?\n[\s\S]*?(?=^## )/m;
      if (!developmentLink.test(source) || !developmentSection.test(source)) {
        throw new Error('README development link or section not found');
      }
      const readme = source
        .replace(developmentLink, '')
        .replace(developmentSection, '')
        .replaceAll('src="./public/', `src="https://cdn.jsdelivr.net/npm/${rootPkg.name}@${rootPkg.version}/`);
      fs.writeFileSync(path.join(distPath, file), readme);
    } else {
      fs.copyFileSync(src, path.join(distPath, file));
    }
  }
});