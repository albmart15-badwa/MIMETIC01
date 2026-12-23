import assert from 'node:assert/strict';
import {publicCrew} from './sync-crew.mjs';
const out=publicCrew([['Javi'],['Gor'],['Fer'],['No'],['mail@sample.com'],['Gor'],['Fuera'],['Baja']],[['Estudio 00','Líder de la nave nodriza','Activo'],['Estudio 05',''],['Estudio 05',''],['Estudio 10','','Suspendido'],['Estudio 10','','Activo'],['Estudio 05','','Activo'],['Estudio 21','','Activo'],['Estudio 01','','Baja']]);
assert.deepEqual(out,{crew:[{name:'Javi',studio:0,leader:true},{name:'Gor',studio:5,leader:false},{name:'Fer',studio:5,leader:false}]});
assert.deepEqual(publicCrew(),{crew:[]});console.log('PASS: roster público, mando 00, varios miembros, exclusión de datos privados y bajas.');
