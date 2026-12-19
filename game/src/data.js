// WINDWARD POST data tables: every count in the title is a real table here.
// 24 islands, 36 mail routes, 8 gliders, 18 upgrades, 12 weather fronts,
// 9 rival pilots, 12 harbour events, 8 cargo kinds. No engine: altitude is
// currency, thermals are income, diving buys speed.

export const ISLANDS = [
  ['Port Saffron','harbour','#f4a259'],['Kestrel Cay','cliff','#e76f51'],
  ['Mothlight Isle','forest','#2a9d8f'],['Brinewick','harbour','#457b9d'],
  ['Cinder Atoll','volcano','#9d4edd'],['Pale Orchard','orchard','#90be6d'],
  ['Gullspire','cliff','#f9c74f'],['Ternmarket','market','#f3722c'],
  ['Low Lantern','marsh','#43aa8b'],['Vesper Holm','forest','#577590'],
  ['Salt Chapel','chapel','#e9c46a'],['Rookery Nine','rookery','#6a4c93'],
  ['Amber Shoal','shoal','#ffb703'],['Fogmother','fog','#8ecae6'],
  ['Copperfin','mine','#bc6c25'],['Wren Hollow','hollow','#606c38'],
  ['Stormledger','ledger','#264653'],['Pearl Diver','lagoon','#00b4d8'],
  ['High Postmaster','peak','#e63946'],['Nettle Bay','bay','#74c69d'],
  ['Osprey Table','mesa','#dDA15e'],['Quiet Quay','quay','#a8dadc'],
  ['Emberfall','volcano','#ef476f'],['Last Lighthouse','lighthouse','#ffd166'],
].map(([name,biome,color],i)=>({id:i,name,biome,color}));

export const CARGO = [
  ['love letters',40,'MAIL'],['seed satchels',55,'SEED'],['brass clockwork',90,'GEARS'],
  ['storm charts',75,'CHARTS'],['honey jars',60,'HONEY'],['kite silk',85,'SILK'],
  ['medicine vials',120,'MEDS'],['the Postmaster\u2019s hat',200,'HAT'],
].map(([name,pay,icon],i)=>({id:i,name,pay,icon}));

// 36 routes: three chapters of twelve legs threading the archipelago.
export const ROUTES = Array.from({length:36},(_,i)=>{
  const from=(i*5+Math.floor(i/6))%24;
  let to=(from+3+(i%7))%24; if(to===from) to=(to+1)%24;
  return {id:i,chapter:Math.floor(i/12)+1,from,to,cargo:i%8,
    rings:4+(i%4),storms:1+Math.floor(i/9),pay:60+i*7,
    name:`Route ${i+1}: ${ISLANDS[from].name} → ${ISLANDS[to].name}`};
});

export const GLIDERS = [
  ['Paper Kite',0,32,1.28,60,'A schoolyard kite with ambitions.'],
  ['Gullwing Mk I',180,34,1.12,75,'The post office standard. Honest wings.'],
  ['Mothlight Special',420,37,0.98,85,'Canvas that glows faintly at dusk.'],
  ['Copperfin Dart',750,41,1.04,90,'Fast, twitchy, beloved by show-offs.'],
  ['Vesper Albatross',1150,39,0.8,110,'Soars for hours on a rumour of lift.'],
  ['Stormledger Rig',1700,44,0.88,130,'Iron-braced for weather-front work.'],
  ['Emberfall Phoenix',2500,48,0.76,140,'Warm updrafts seem to follow it.'],
  ['The Postmaster',3800,53,0.66,170,'One wing is a sail. The other is a promise.'],
].map(([name,cost,cruise,sink,hull,blurb],i)=>({id:i,name,cost,cruise,sink,hull,blurb}));

export const UPGRADES = [
  ['Waxed Canvas I',90,'sink',-0.08],['Waxed Canvas II',200,'sink',-0.08],['Waxed Canvas III',380,'sink',-0.1],
  ['Longer Spars I',110,'lift',0.12],['Longer Spars II',240,'lift',0.12],['Longer Spars III',430,'lift',0.16],
  ['Brass Compass',80,'ring',25],['Ring-Sight Lens',190,'ring',35],['Postmaster\u2019s Eye',360,'ring',50],
  ['Padded Cargo Pod',100,'cargo',0.15],['Honeycomb Pod',230,'cargo',0.2],['Feather-Lined Vault',420,'cargo',0.3],
  ['Oak Ribs',120,'hull',20],['Iron Ribs',260,'hull',30],['Stormledger Frame',470,'hull',45],
  ['Tailwind Ribbons',95,'speed',2],['Dive Fins',215,'speed',3],['Phoenix Tail',400,'speed',4],
].map(([name,cost,kind,amount],i)=>({id:i,name,cost,kind,amount}));

export const WEATHERS = [
  ['Glass Calm',0,0,'No wind. Pure thermals or pure regret.'],
  ['Trade Wind',6,90,'A steady easterly gift.'],
  ['Salt Breeze',4,200,'Smells of brine and second chances.'],
  ['Kestrel Gusts',9,45,'Punchy lift near the cliffs.'],
  ['Fogmother\u2019s Veil',3,310,'Rings glow through the murk.'],
  ['Ember Updraft',5,160,'Warm air off the volcano.'],
  ['Rookery Squall',11,260,'The birds know something.'],
  ['Lantern Drift',4,20,'Slow air, long golden light.'],
  ['Copper Crosswind',8,130,'Mind the drift on final.'],
  ['Stormledger Front',13,285,'Named, priced, and coming anyway.'],
  ['Pearl Monsoon',10,70,'Rain that pays in lift.'],
  ['The Long Exhale',7,340,'The whole sea breathes out.'],
].map(([name,wind,dir,blurb],i)=>({id:i,name,wind,dir,blurb}));

export const RIVALS = [
  ['Mara Kestrel','never brakes'],['Old Tam Gull','reads clouds like letters'],
  ['Ivo Copperfin','dives first, thinks later'],['Sister Vesper','silent, always ahead'],
  ['Pip Rookery','nine years old, terrifying'],['Captain Brine','retired, allegedly'],
  ['Ana Lantern','flies by lamplight'],['The Fogmother','may not exist'],
  ['Postmaster Wren','your boss. Watching.'],
].map(([name,tag],i)=>({id:i,name,tag,skill:0.82+i*0.045}));

export const EVENTS = [
  ['A fisher waves a spare thermos.','Take the tea (+hull)','Trade a stamp (+credits)'],
  ['Gulls have nested in the cargo pod.','Shoo gently (+score)','Hire them as lookouts (+lift)'],
  ['The harbourmaster owes you a favour.','Cash it in (+credits)','Ask for repairs (+hull)'],
  ['A rival left a note: "nice banking."','Frame it (+score)','Race them tomorrow (+speed)'],
  ['Storm charts need redrawing.','Help redraw (+credits)','Study them (+ring sight)'],
  ['Kite silk in the rigging!','Patch the wing (+hull)','Sell the silk (+credits)'],
  ['The lighthouse keeper is lonely.','Stay for supper (+hull)','Deliver early (+score)'],
  ['A thermal map, half-finished.','Finish it (+lift)','Sell copies (+credits)'],
  ['Bees. So many bees.','Honey for the road (+credits)','Bee escort (+score)'],
  ['Your shadow crosses a whale.','Wave (+score)','Follow it (+lift)'],
  ['The Postmaster inspects your logbook.','Show the rings (+score)','Show the receipts (+credits)'],
  ['A spare sail, sun-bleached.','Fit it (+speed)','Trade it (+hull)'],
].map(([text,a,b],i)=>({id:i,text,a,b}));

export const COUNTS = {islands:ISLANDS.length,routes:ROUTES.length,
  gliders:GLIDERS.length,upgrades:UPGRADES.length,weathers:WEATHERS.length,
  rivals:RIVALS.length,events:EVENTS.length,cargo:CARGO.length};

export const TITLE = 'WINDWARD POST: NO ENGINE — ALTITUDE IS CURRENCY, THERMALS ARE INCOME — 24 islands, 36 mail routes, 8 gliders, 18 upgrades, 12 weather fronts, 9 rival pilots; dive to buy speed, bank to climb';
