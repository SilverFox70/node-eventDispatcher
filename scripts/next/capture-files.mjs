import { mkdirSync, readdirSync, copyFileSync, constants } from 'node:fs';
import { join } from 'node:path';

/** Copy raw inputs exclusively; never copy/replace an older measurement report. */
export function copyCaptures(source, target, prefix='') {
  for(const name of ['v8-server','v8-test']) {
    mkdirSync(join(target,name),{recursive:true});
    for(const file of readdirSync(join(source,name)))copyFileSync(join(source,name,file),join(target,name,prefix+file),constants.COPYFILE_EXCL);
  }
  for(const file of readdirSync(source).filter(name=>name.startsWith('browser-')&&name.endsWith('.json'))) {
    copyFileSync(join(source,file),join(target,'browser-'+prefix+file.slice(8)),constants.COPYFILE_EXCL);
  }
}
