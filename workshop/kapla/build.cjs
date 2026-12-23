require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,outfile:'dist/app.js'});require('fs').copyFileSync('index.html','dist/index.html')
