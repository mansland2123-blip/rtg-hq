import {packager} from '@electron/packager';
const [platform]=process.argv.slice(2);
console.log(await packager({dir:'../app',out:process.env.OUT||'../dist',platform,arch:'x64',overwrite:true,electronVersion:'45.8.2',name:'RTG HQ',icon:platform==='win32'?'../app/icon.ico':undefined,asar:true,quiet:true}));
