'use strict';
// Typed artwork inherits currentColor only where the source SVG marks its outline or center dot.
const ItemIcons=(()=>{
 const namespace='http://www.w3.org/2000/svg';
 const typedNames=['pokemon-candy','type-candy-s','type-candy-m'];
 function typed(name,type){
  if(!typedNames.includes(name))throw new RangeError('Unknown typed item icon');
  const svg=document.createElementNS(namespace,'svg');
  const use=document.createElementNS(namespace,'use');
  svg.setAttribute('class','item-icon');
  svg.setAttribute('viewBox','0 0 30 30');
  svg.setAttribute('width','30');
  svg.setAttribute('height','30');
  svg.setAttribute('aria-hidden','true');
  svg.style.color=Object.hasOwn(PokemonTypes.colors,type)?PokemonTypes.colors[type]:'black';
  use.setAttribute('href',name==='pokemon-candy'?'#record-pokemon-candy-icon':'assets/items/'+name+'.svg#icon');
  svg.append(use);
  return svg;
 }
 return {typed};
})();
