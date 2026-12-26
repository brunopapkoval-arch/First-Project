// Blocks Claude's edit tools from changing a file that already exists in second-brain/raw/. New files are allowed.
import fs from 'node:fs';import path from 'node:path';
const {tool_input:i={},cwd}=JSON.parse(fs.readFileSync(0,'utf8'));
const f=i.file_path??i.notebook_path;
if(f){
 const root=path.resolve(import.meta.dirname,'../../second-brain/raw'),p=path.resolve(cwd??'.',f);
 if(p.startsWith(root+path.sep)&&fs.existsSync(p)){console.error('raw/ is read-only: add a new dated file instead of changing this one.');process.exit(2)}
}
