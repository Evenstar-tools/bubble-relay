const fs = require('node:fs'), path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const art = fs.readFileSync(path.join(__dirname, 'assets', 'depth.png')).toString('base64');
const sounds = { score:'two-lights.mp3', sea:'blue-water.mp3', fx:'brass-and-air.wav' };
const bank = Object.fromEntries(Object.entries(sounds).map(([id, file]) =>
  [id, fs.readFileSync(path.join(__dirname, 'assets', file)).toString('base64')]));
function script(file) {
  const src = read('src/'+file+'.js');
  new Function(src);
  return file === 'audio' ? src.replace('/*SOUND_BANK*/{}', () => JSON.stringify(bank)) : src;
}
const inline = files => '<script>'+files.map(script).join('\n;\n').replace(/<\/script/gi,'<\\/script')+'</script>';
const html = read('src/shell.html')
  .replace('<!--STRINGS-->',()=>inline(['strings']))
  .replace('<!--CODE-->',()=>inline(['audio','diver','sea','game']))
  .replace('SEA_DATA',()=> 'data:image/png;base64,'+art);
fs.writeFileSync(path.join(__dirname,'借我一口气.html'),html,'utf8');
fs.mkdirSync(path.join(__dirname,'docs'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'docs','index.html'),html,'utf8');
console.log('借我一口气.html · '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MB');
