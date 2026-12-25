/* Cinematic export contract follows the game assets/cinematic-player.js. */
(function(root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CinematicValidation = api;
})(typeof window === 'object' ? window : null, function() {
  'use strict';
  var gamePoses = ['neutral','wave','bow','cheer','point','shrug','think','curtsy','dance'];
  var sets = ['cyclical-city-gate','cyclical-city-plaza'];
  var spawns = ['stage-left','stage-right','center','stage-center'];
  var finite = Number.isFinite;
  function validate(seq, knownIds) {
    var errors = [], warnings = [], eps = 0.0001;
    function require(ok, message) { if (!ok) errors.push(message); }
    function obj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
    function vector(v) { return Array.isArray(v) && v.length === 3 && v.every(finite); }
    function string(x) { return typeof x === 'string' && x.trim().length > 0; }
    if (!obj(seq)) return {errors:['Expected a sequence object.'],warnings:warnings};
    require(seq.schema === 'selsocsoc.cinematic.v1','Unsupported sequence schema.');
    require(typeof seq.id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(seq.id), 'Invalid cinematic filename ID.');
    require(string(seq.title), 'Title required.');
    require(finite(seq.duration) && seq.duration > 0, 'Duration must be positive.');
    var max = seq.duration;
    function inTime(t) { return finite(t) && t >= 0 && t <= max + eps; }
    if (seq.set) require(sets.indexOf(seq.set.id) !== -1, 'Unknown stage set.');
    require(Array.isArray(seq.actors) && seq.actors.length > 0 && seq.actors.length <= 2, 'Studio requires one or two actors.');
    (Array.isArray(seq.actors) ? seq.actors : []).forEach(function(a,i) {
      var label = 'Actor '+(i+1);
      if (!obj(a)) { errors.push(label+' is invalid.'); return; }
      require(string(a.id) && (!knownIds || knownIds.indexOf(a.id) !== -1),label+' has an unknown character ID.');
      require(spawns.indexOf(a.spawn) !== -1,label+' uses an unknown spawn.');
      require(Array.isArray(a.beats) && a.beats.length > 0,label+' needs at least one beat.');
      var last = -1, end = -1;
      (Array.isArray(a.beats) ? a.beats : []).forEach(function(b,j) {
        var at = label+' beat '+(j+1);
        if (!obj(b)) { errors.push(at+' is invalid.'); return; }
        require(inTime(b.time) && finite(b.duration) && b.duration > 0 && b.time+b.duration <= max+eps,at+' has invalid timing.');
        require(b.time >= last && b.time >= end-eps,at+' overlaps or is out of order.');
        last = b.time; end = b.time+b.duration;
        require(gamePoses.indexOf(b.action || b.pose) !== -1,at+' uses a pose unsupported by the game player ('+(b.action || b.pose)+').');
      });
    });
    function keys(track, name, check) {
      if (!Array.isArray(track)) { errors.push(name+' keys must be an array.'); return; }
      track.forEach(function(k,i) {
        var label = name+' key '+(i+1);
        if (!obj(k)) { errors.push(label+' is invalid.'); return; }
        require(inTime(k.time), label+' is outside the sequence.');
        check(k,label);
      });
    }
    if (obj(seq.camera)) {
      var tr = seq.camera.transform || {};
      require(vector(tr.position) && vector(tr.rotationDegrees),'Camera transform requires two finite 3D vectors.');
      keys(seq.camera.keys,'Camera',function(k,l){
        if (k.position !== undefined) require(vector(k.position),l+' has invalid position.');
        if (k.rotationDegrees !== undefined) require(vector(k.rotationDegrees),l+' has invalid rotation.');
        if (k.lens !== undefined) require(finite(k.lens) && k.lens > 0,l+' has invalid lens.');
        if (k.frame !== undefined) require(['wide','medium','close'].indexOf(k.frame)!==-1,l+' has unknown framing.');
      });
    } else errors.push('Camera required.');
    if (obj(seq.lighting)) keys(seq.lighting.keys,'Lighting',function(k,l){require(finite(k.intensity)&&k.intensity>=0,l+' has invalid intensity.');});
    else errors.push('Lighting required.');
    if (!Array.isArray(seq.dialogue)) errors.push('Dialogue must be an array.');
    (Array.isArray(seq.dialogue)?seq.dialogue:[]).forEach(function(d,i){
      var l='Dialogue '+(i+1);
      if (!obj(d)) { errors.push(l+' is invalid.'); return; }
      require(inTime(d.time) && inTime(d.end) && d.end>d.time,l+' has invalid timing.');
      require(string(d.speaker) && string(d.text),l+' needs a speaker and text.');
    });
    var dialogue = (Array.isArray(seq.dialogue)?seq.dialogue:[]).filter(obj).slice().sort(function(a,b){return a.time-b.time;});
    for(var i=1;i<dialogue.length;i++) if(dialogue[i].time < dialogue[i-1].end-eps) warnings.push('Overlapping lines: the game displays only the first active subtitle.');
    if (seq.playback && seq.playback.loop) warnings.push('A looping scene must be skipped to return control.');
    return {errors:errors,warnings:warnings};
  }
  return {validate:validate,gamePoses:gamePoses.slice()};
});
