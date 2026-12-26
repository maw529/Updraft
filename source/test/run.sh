# bundle a headless test and run it: bash test/run.sh probe marisol
f=$1; shift; npx esbuild test/$f.mjs --bundle --platform=node --format=esm --loader:.webp=empty --loader:.mp3=empty --loader:.bin=empty --outfile=/tmp/t_$f.mjs --log-level=warning && node /tmp/t_$f.mjs "$@"
