import {refresh} from './refresh.mjs';
import {mkdir,copyFile} from 'node:fs/promises';
await refresh();await mkdir('public',{recursive:true});await copyFile('index.html','public/index.html');
