'use strict';
const byId=id=>document.getElementById(id);
function launch(tree,create=false) {
  try {
    tree.key='standalone';
    if (!Array.isArray(tree.people)||!Array.isArray(tree.edges)) throw Error('Неверный формат');
    const data=JSON.stringify(tree);
    byId('data').textContent=data.replaceAll('<','\\u003c');
    byId('research').textContent=JSON.stringify({report:'',links:{},sections:{}});
    startApp({saved:null,async save(value){localStorage.setItem('family-map-standalone',value)}});
    byId('locked').remove();
    if(create)byId('new').click();
  } catch(e) {byId('notice').textContent='Не удалось открыть дерево. Проверьте формат JSON.'}
}
let savedTree;
try {savedTree=JSON.parse(localStorage.getItem('family-map-standalone'))} catch{}
if(!savedTree?.people?.length)savedTree=null;
byId('resumeLocal').hidden=!savedTree;
byId('resumeLocal').onclick=()=>launch(savedTree,!savedTree.people.length);
const replace=()=>!savedTree||confirm('Заменить сохранённое в этом браузере дерево?');
byId('openLocal').onclick=()=>byId('chooseLocal').click();
byId('chooseLocal').onchange=async e=>{
  let f=e.target.files[0];if(!f)return;
  try {const tree=JSON.parse(await f.text());if(replace())launch(tree)}
  catch {byId('notice').textContent='Откройте файл в формате JSON.'}
  e.target.value='';
};
byId('newLocal').onclick=()=>{if(replace())launch({people:[],edges:[]},true)};
