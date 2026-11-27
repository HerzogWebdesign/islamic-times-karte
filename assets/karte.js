/* Islamic Times preview – English adaptation of the IZ travel-blog map script (islamische-zeitung.de/reiseblog-karte/, state 27 Nov 2026). UI strings translated; drawing logic unchanged. */
/* REISEBLOG-KARTE · ZEICHEN- UND BEDIENLOGIK
 * Ziel: wp-content/themes/iz-2025-child/js/reiseblog/karte.js
 *
 * Gebaut am 2026-10-06, Auftrag A-0922. Block R-05 des Bauplans
 * IZ-Kompass/3_Architekturplan_Reiseblog_Karte.md.
 *
 * UEBERNOMMEN aus Entwuerfe/IZ-Reiseblog-Karte-Entwurf.html (Umbau ist kein
 * Neuentwurf), und das ist der ueberwiegende Teil: die Projektion, der
 * Aufbau der sieben Ebenen, die Ringlisten-zu-Pfad-Rechnung, die
 * Strichstaerke nach Bedeutung des Flusses, die Schwerpunktberechnung der
 * Beschriftung, die Sichtbarkeitsschwellen, Zoom und Pan ueber die viewBox,
 * die Pointer-Events fuer Maus, Stift und Finger, die Tastatursteuerung, die
 * Punktbuendelung und die Randkorrektur der Vorschaukachel.
 *
 * GEAENDERT, jede Stelle mit benanntem Anlass:
 *  1. 🔴 DIE 15 VORSCHAUPUNKTE SIND ERSATZLOS WEG, samt der Ortstabelle, aus
 *     der sie stammten. Anlass: Warnung 2 des Bauplans. Sie kamen aus einer
 *     automatischen Zuweisung, die Athen, Florenz, Neapel und Olympia in die
 *     Vereinigten Staaten verlegte. Sie waren ein Bild, kein Datenbestand.
 *     Die Punkte kommen jetzt ausschliesslich aus WordPress - also aus
 *     Feldern, die ein Mensch ausgefuellt hat.
 *     🔴 ES WIRD KEIN WEG GEBAUT, DER KOORDINATEN AUTOMATISCH SETZT - auch
 *     nicht "als Vorschlag", auch nicht "nur beim ersten Mal".
 *  2. 🔴 DER SITZUNGSSPEICHER IST WEG. Der Entwurf legte bei jedem Klick
 *     einen Merker in sessionStorage ab. Entschieden von Abdelkabir am
 *     2026-10-06: Der Rueckweg-Knopf wird OHNE JEDES SPEICHERN IM BROWSER
 *     gebaut - er sieht nur nach, von welcher Seite der Leser kam. Damit
 *     entfaellt die Frage nach § 25 TDDDG vollstaendig. Der Preis ist
 *     benannt: Der Knopf verschwindet, sobald der Leser innerhalb des
 *     Berichts weiterklickt. Siehe js/reiseblog/zurueck.js.
 *  3. Die Liste wird NICHT mehr hier erzeugt. Sie steht serverseitig im
 *     HTML - damit sie ohne JavaScript, mit Vorleseprogramm und fuer
 *     Suchmaschinen da ist. Der Entwurf baute sie nur deshalb hier, weil er
 *     keinen Server hatte.
 *  4. Der Hinweistext "X von 61" ist weg. Es sind 73, und jede getippte Zahl
 *     wird wieder falsch. Die Vorlage zaehlt sie aus der Datenbank.
 *  5. Die Schraffurlinien tragen eine Klasse statt eines Hex-Werts. Der
 *     Entwurf schrieb die Farbe hier als Hex hinein; sie steht jetzt in
 *     css/reiseblog/karte.css und kommt dort aus einem Token.
 *  6. Klassen und Kennungen tragen den Praefix iz-reise. Am 2026-10-06
 *     gemessen: in Child- und Eltern-Theme 0 Treffer (Gegenprobe des
 *     Messwegs: "iz-kal-" wird gefunden).
 *  7. Fehlt etwas, bricht die Datei STILL und vollstaendig ab, statt eine
 *     halbe Karte zu zeichnen. Der Entwurf durfte davon ausgehen, dass alles
 *     da ist - eine WordPress-Seite darf das nicht. Ohne Punkte bleibt die
 *     Buehne leer und die Liste darunter traegt die Seite.
 *
 * 🔴 KEIN FREMDANBIETER: Diese Datei ruft nichts von aussen ab. Kein
 * Kachelabruf, keine Adressabfrage, kein fremdes Skript, keine Schriftart
 * von einem fremden Server.
 *
 * ⟲ 2026-10-27, GESTALTUNG (Rueckmeldung Christian vom selben Tag; Sicherung
 * der Vorfassung unter private/sicherungen/landkarte-gestaltung-20261027/):
 *  a) Ansicht fuellt die Buehne aus dem Datenausschnitt („cover"), kein
 *     leerer Rand links/rechts mehr; Verschieben und Zoomen bleiben im
 *     Datenausschnitt. Startansicht = Schwerpunkt der Berichte.
 *  b) Keine Zahlenkreise: Ort-Punkt, Ort mit mehreren Berichten (Ring),
 *     Buendel (drei Punkte). Vorschau als Liste je Ort.
 *  c) Liste -> Karte: Knoepfe „Auf der Karte zeigen" unter der Karte.
 *  d) Beschriftungen erst ab hoeherer Zoomstufe (ruhigere Uebersicht).
 *  Ebenen, Projektion und Geodaten sind unveraendert.
 *
 * ⟲ 2026-10-27 (3), Rueckmeldung: ruckelig, Rad kapert die Seite,
 * Vorschau-Liste nicht bedienbar. Zeichnen in zwei Stufen (Abschnitt 4),
 * gleichartige Pfade zusammengefasst, Rad nur mit Strg/Cmd oder nach Klick,
 * ein Finger scrollt die Seite, zwei bewegen die Karte, Vorschau nur per
 * Klick. Sicherung: private/sicherungen/landkarte-gestaltung3-20261027/.
 */
"use strict";
(function () {

	/* ==========================================================
	   1. Daten - und die Pruefung, ob sie ueberhaupt da sind
	   ========================================================== */
	var GEO    = window.IZ_REISE_GEO;
	var PUNKTE = Array.isArray( window.IZ_REISE_PUNKTE ) ? window.IZ_REISE_PUNKTE : [];

	/* ⟲ 2026-10-17, Block P-04 (A-1022): DIE ARTEN DER PUNKTE.
	   Sie kommen aus dem Verzeichnis im Plugin und werden hier NICHT
	   aufgezaehlt - dieses Skript kennt keine einzige Art mit Namen. Eine
	   weitere Art braucht deshalb KEINE Zeile in dieser Datei. */
	var ARTEN = ( window.IZ_REISE_ARTEN && typeof window.IZ_REISE_ARTEN === "object" )
		? window.IZ_REISE_ARTEN : {};

	var buehne = document.getElementById( "iz-reise-buehne" );
	var svg    = document.getElementById( "iz-reise-karte" );

	/* Ohne Buehne, ohne SVG oder ohne Geometrie wird NICHTS gezeichnet. Die
	   Liste unter der Karte steht serverseitig im HTML und traegt die Seite
	   auch dann. */
	if ( ! buehne || ! svg || ! GEO || ! GEO.bbox ) {
		return;
	}

	var main        = document.getElementById( "iz-reise-main" ) || document.body;
	var markerEbene = document.getElementById( "iz-reise-markerebene" );
	var kachel      = document.getElementById( "iz-reise-kachel" );
	var statusText  = document.getElementById( "iz-reise-status" );
	if ( ! markerEbene || ! kachel ) {
		return;
	}

	/* ==========================================================
	   2. Projektion - Plattkarte mit Standardparallele 40 Grad Nord.
	      Laengengrade werden mit cos(40°) gestaucht, damit der
	      Mittelmeerraum nicht in die Breite gezogen wird.
	   ========================================================== */
	var K  = Math.cos( 40 * Math.PI / 180 );
	var px = function ( lon ) { return lon * K; };
	var py = function ( lat ) { return -lat; };

	var BB = GEO.bbox;                       // [lonMin,latMin,lonMax,latMax]
	var X0 = px( BB[0] ), X1 = px( BB[2] );
	var Y0 = py( BB[3] ), Y1 = py( BB[1] );
	var HEIM = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };

	/* ==========================================================
	   3. SVG aufbauen
	   ========================================================== */
	var NS = "http://www.w3.org/2000/svg";   // XML-Namensraum, kein Abruf
	var el = function ( n, a ) {
		var e = document.createElementNS( NS, n );
		for ( var k in a ) { e.setAttribute( k, a[ k ] ); }
		return e;
	};

	/* Ringlisten -> Pfad. Aeussere und innere Ringe teilen sich einen Pfad,
	   evenodd traegt die Loecher aus. */
	function polyPfad( polys ) {
		var d = "", i, rings, ring, r, p;
		for ( r = 0; r < polys.length; r++ ) {
			rings = polys[ r ];
			for ( p = 0; p < rings.length; p++ ) {
				ring = rings[ p ];
				d += "M";
				for ( i = 0; i < ring.length; i++ ) {
					d += ( i ? "L" : "" ) + px( ring[ i ][ 0 ] ).toFixed( 3 ) + " " + py( ring[ i ][ 1 ] ).toFixed( 3 );
				}
				d += "Z";
			}
		}
		return d;
	}

	function linienPfad( linien ) {
		var d = "", i, j, l;
		for ( j = 0; j < linien.length; j++ ) {
			l = linien[ j ];
			d += "M";
			for ( i = 0; i < l.length; i++ ) {
				d += ( i ? "L" : "" ) + px( l[ i ][ 0 ] ).toFixed( 3 ) + " " + py( l[ i ][ 1 ] ).toFixed( 3 );
			}
		}
		return d;
	}

	function gruppe( klasse ) {
		var g = el( "g", { "class": klasse || "" } );
		svg.appendChild( g );
		return g;
	}

	/* Schraffur fuer die Gebirgsflaechen: die Hoehenstufe wird dadurch nicht
	   allein ueber Farbe transportiert (WCAG 1.4.1). Die Linienfarbe kommt
	   aus dem Stylesheet, nicht aus dieser Datei. */
	/* ⟲ 2026-10-27: Abstand und Strich der Schraffur werden in BILDSCHIRM-
	   PIXELN gehalten (anwenden() rechnet sie je Zoomstufe um). Vorher
	   standen sie in Kartenkoordinaten - in der Uebersicht wurden daraus
	   breite Schraegbalken quer ueber Sahara und Anatolien. */
	var muster = [];
	var defs = el( "defs" );
	[ [ "iz-reise-schraffur1", 7, ".7", ".30" ], [ "iz-reise-schraffur2", 5, ".9", ".42" ] ].forEach( function ( s ) {
		var pat = el( "pattern", {
			id: s[0], width: s[1], height: s[1],
			patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)"
		} );
		pat.appendChild( el( "line", {
			"class": "iz-reise-schraffurlinie",
			x1: 0, y1: 0, x2: 0, y2: s[1],
			"stroke-width": s[2], "stroke-opacity": s[3]
		} ) );
		defs.appendChild( pat );
		muster.push( { pat: pat, linie: pat.firstChild, abstand: s[1], strich: parseFloat( s[2] ) } );
	} );
	svg.appendChild( defs );

	/* -- Ebene 1: Meer als Grundflaeche. Bewusst grosszuegiger als der
	      Ausschnitt, damit beim Anpassen an das Buehnenformat kein
	      unbedeckter Rand entsteht. -- */
	svg.appendChild( el( "rect", {
		"class": "iz-reise-meer",
		x: X0 - ( X1 - X0 ), y: Y0 - ( Y1 - Y0 ),
		width: ( X1 - X0 ) * 3, height: ( Y1 - Y0 ) * 3
	} ) );

	function liste( name ) {
		return Array.isArray( GEO[ name ] ) ? GEO[ name ] : [];
	}

	/* ⟲ 2026-10-27 (3), „ruckelig": Pfade gleicher Gestaltung werden zu
	   EINEM Pfad zusammengefasst (vorher rund 800 Einzelpfade, jetzt rund
	   30). Darstellung unveraendert; der Browser muss beim Zeichnen nur
	   noch wenige Objekte vorbereiten. Gemessen im Bericht gestaltung3. */
	function sammelPfad( g, attrs, teile ) {
		if ( ! teile.length ) { return; }
		attrs.d = teile.join( "" );
		g.appendChild( el( "path", attrs ) );
	}

	/* -- Ebene 2: Landmasse. Deckend, damit die Beigetoene warm bleiben. -- */
	var gLand = gruppe();
	var landPfade = liste( "laender" ).map( function ( l ) { return polyPfad( l.g ); } );
	sammelPfad( gLand, { "class": "iz-reise-land", "fill-rule": "evenodd" }, landPfade );

	/* -- Ebene 3: Tiefland -- */
	var gTief = gruppe();
	sammelPfad( gTief, { "class": "iz-reise-tiefland", "fill-rule": "evenodd", "fill-opacity": ".85" },
		liste( "tiefland" ).map( function ( t ) { return polyPfad( t.g ); } ) );

	/* -- Ebene 4: Gebirge, zwei Hoehenstufen + Schraffur + Kontur -- */
	var gBerg = gruppe();
	var berg = { 1: [], 2: [] };
	liste( "gebirge" ).forEach( function ( b ) { berg[ b.h === 2 ? 2 : 1 ].push( polyPfad( b.g ) ); } );
	sammelPfad( gBerg, { "class": "iz-reise-berg-mittel", "fill-rule": "evenodd" }, berg[1] );
	sammelPfad( gBerg, { "class": "iz-reise-berg-hoch", "fill-rule": "evenodd" }, berg[2] );
	sammelPfad( gBerg, { fill: "url(#iz-reise-schraffur1)", "fill-rule": "evenodd" }, berg[1] );
	sammelPfad( gBerg, { fill: "url(#iz-reise-schraffur2)", "fill-rule": "evenodd" }, berg[2] );
	sammelPfad( gBerg, { "class": "iz-reise-bergkontur", "fill-rule": "evenodd" }, berg[1].concat( berg[2] ) );

	/* -- Ebene 5: Staatsgrenzen dezent gestrichelt, Kuestenlinie kraeftig.
	      🔴 Die Kueste traegt die Unterscheidung zwischen Land und Meer -
	      gemessen 3,59:1. Nicht abschwaechen. -- */
	var gGrenze = gruppe();
	sammelPfad( gGrenze, { "class": "iz-reise-grenze", "fill-rule": "evenodd" }, landPfade );
	var gKueste = gruppe();
	gKueste.appendChild( el( "path", { "class": "iz-reise-kueste", d: linienPfad( liste( "kueste" ) ) } ) );

	/* -- Ebene 6: Gewaesser. Die Rangzahl steuert die Strichstaerke; Fluesse
	      gleichen Rangs teilen sich einen Pfad. -- */
	var gWasser = gruppe();
	var nachRang = {};
	liste( "fluesse" ).forEach( function ( f ) {
		var r = typeof f.r === "number" ? f.r : 10;
		( nachRang[ r ] = nachRang[ r ] || [] ).push( linienPfad( f.g ) );
	} );
	Object.keys( nachRang ).forEach( function ( k ) {
		var r = +k;
		sammelPfad( gWasser, {
			"class": "iz-reise-fluss",
			"stroke-width": Math.max( .45, 2.3 - r * 0.19 ).toFixed( 2 ),
			"stroke-opacity": ( 0.9 - r * 0.03 ).toFixed( 2 )
		}, nachRang[ k ] );
	} );
	sammelPfad( gWasser, { "class": "iz-reise-see", "fill-rule": "evenodd" },
		liste( "seen" ).map( function ( s ) { return polyPfad( s.g ); } ) );

	/* -- Ebene 7: Beschriftung. Erscheint erst ab einer Zoomstufe, damit die
	      Uebersicht ruhig bleibt. -- */
	var gText = gruppe( "iz-reise-beschriftung" );

	function schwerpunkt( polys ) {
		var bx = 1e9, by = 1e9, bX = -1e9, bY = -1e9, r, i, p;
		for ( r = 0; r < polys.length; r++ ) {
			for ( i = 0; i < polys[ r ][ 0 ].length; i++ ) {
				p = polys[ r ][ 0 ][ i ];
				if ( p[0] < bx ) { bx = p[0]; }
				if ( p[0] > bX ) { bX = p[0]; }
				if ( p[1] < by ) { by = p[1]; }
				if ( p[1] > bY ) { bY = p[1]; }
			}
		}
		return [ ( bx + bX ) / 2, ( by + bY ) / 2 ];
	}

	var labels = [];
	liste( "gebirge" ).forEach( function ( b ) {
		if ( ! b.n ) { return; }
		var c = schwerpunkt( b.g );
		var t = el( "text", {
			"class": "iz-reise-lbl-berg",
			x: px( c[0] ).toFixed( 2 ), y: py( c[1] ).toFixed( 2 ), "text-anchor": "middle"
		} );
		t.textContent = b.n.toUpperCase();
		gText.appendChild( t );
		/* ab: Zoomstufe, ab der das Label erscheint; gr: Grundgroesse in px */
		labels.push( { el: t, ab: b.h === 2 ? 1.6 : 2.6, gr: b.h === 2 ? 10.5 : 9 } );
	} );
	liste( "seen" ).forEach( function ( s ) {
		if ( ! s.n ) { return; }
		var c = schwerpunkt( s.g );
		var t = el( "text", {
			"class": "iz-reise-lbl-wasser",
			x: px( c[0] ).toFixed( 2 ), y: py( c[1] ).toFixed( 2 ), "text-anchor": "middle"
		} );
		t.textContent = s.n;
		gText.appendChild( t );
		labels.push( { el: t, ab: 3.0, gr: 9 } );
	} );


	/* ==========================================================
	   4. Zoom und Pan

	   ⟲ 2026-10-27: Die Ansicht FUELLT die Buehne aus dem Datenausschnitt
	   („cover"); Verschieben und Zoomen bleiben in GEO.bbox geklemmt.

	   ⟲ 2026-10-27 (3), Rueckmeldung „ziemlich ruckelig":
	   ZWEI STUFEN DES ZEICHNENS.
	    a) Waehrend einer Bewegung (Ziehen, Rad, zwei Finger, Animation)
	       wird die schon gezeichnete Karte nur per CSS-Transform verschoben
	       und skaliert - einmal je Bildschirmbild (requestAnimationFrame).
	       Das SVG wird dabei NICHT neu gerastert, die Punkte werden nur
	       verschoben, nicht neu gebaut. Gemessen vorher: jede
	       Mausradstufe/jeder Ziehschritt rasterte die ganze Karte neu
	       (rund 33-46 ms je Bild, davon rund 30 ms Schraffur).
	    b) Kommt die Bewegung zur Ruhe (180 ms) oder reicht der
	       vorgezeichnete Rand nicht mehr, wird EINMAL scharf neu
	       gezeichnet: viewBox, Beschriftung, Schraffur, Buendelung.
	   Das SVG ist doppelt so gross wie die Buehne (je 50 % Rand), damit
	   beim Verschieben kein leerer Rand aufblitzt.
	   ========================================================== */
	var vb    = { x: HEIM.x, y: HEIM.y, w: HEIM.w, h: HEIM.h };   /* gewuenschte Ansicht */
	var vbG   = null;                                             /* gezeichnete Ansicht */
	var START = null;
	var ASP   = 1;
	var RUHIG = window.matchMedia( "(prefers-reduced-motion: reduce)" ).matches;
	var BW = 1, BH = 1;                                           /* Buehnengroesse in px */

	svg.setAttribute( "preserveAspectRatio", "none" );

	function masse() {
		var r = buehne.getBoundingClientRect();
		if ( r.width && r.height ) { BW = r.width; BH = r.height; }
	}

	/* Stufe b: scharf zeichnen. */
	function anwenden() {
		clearTimeout( ruheTimer );
		if ( bildPlan ) { cancelAnimationFrame( bildPlan ); bildPlan = 0; }
		masse();
		vbG = { x: vb.x, y: vb.y, w: vb.w, h: vb.h };
		svg.setAttribute( "viewBox",
			( vbG.x - vbG.w / 2 ) + " " + ( vbG.y - vbG.h / 2 ) + " " + ( vbG.w * 2 ) + " " + ( vbG.h * 2 ) );
		svg.style.transform = "";
		var je = vbG.w / BW;
		var stufe = ( START ? START.w : HEIM.w ) / vbG.w;
		labels.forEach( function ( l ) {
			l.el.style.display  = stufe >= l.ab ? "" : "none";
			l.el.style.fontSize = ( l.gr * je ).toFixed( 4 ) + "px";
		} );
		muster.forEach( function ( m ) {
			var a = ( m.abstand * je ).toFixed( 5 );
			m.pat.setAttribute( "width", a );
			m.pat.setAttribute( "height", a );
			m.linie.setAttribute( "y2", a );
			m.linie.setAttribute( "stroke-width", ( m.strich * je ).toFixed( 5 ) );
		} );
		markerZeichnen();
	}

	/* Stufe a: nur verschieben/skalieren, einmal je Bild. */
	var bildPlan = 0, ruheTimer = 0;
	function bewegen() {
		if ( ! bildPlan ) { bildPlan = requestAnimationFrame( bild ); }
		clearTimeout( ruheTimer );
		ruheTimer = setTimeout( anwenden, 180 );
	}
	function bild() {
		bildPlan = 0;
		if ( ! vbG ) { anwenden(); return; }
		var s  = vbG.w / vb.w;
		var tx = ( vbG.x - vb.x ) / vb.w * BW;
		var ty = ( vbG.y - vb.y ) / vb.h * BH;
		/* Reicht der vorgezeichnete Rand nicht mehr, sofort neu zeichnen. */
		var l = -tx / s, r = ( BW - tx ) / s, o = -ty / s, u = ( BH - ty ) / s;
		if ( s < .55 || s > 2.6 || l < -BW / 2 || r > BW * 1.5 || o < -BH / 2 || u > BH * 1.5 ) { anwenden(); return; }
		var cx = BW / 2, cy = BH / 2;
		svg.style.transform = "translate(" + ( tx + cx - s * cx ).toFixed( 2 ) + "px," + ( ty + cy - s * cy ).toFixed( 2 ) + "px) scale(" + s.toFixed( 5 ) + ")";
		markerVerschieben();
		if ( offenKnopf ) { positionieren( offenKnopf ); }
	}

	function passen() {
		masse();
		ASP = BW / BH;
		var bw = X1 - X0, bh = Y1 - Y0;
		if ( ASP > bw / bh ) {
			HEIM.w = bw; HEIM.h = bw / ASP; HEIM.x = X0; HEIM.y = Y0 + ( bh - HEIM.h ) / 2;
		} else {
			HEIM.h = bh; HEIM.w = bh * ASP; HEIM.y = Y0; HEIM.x = X0 + ( bw - HEIM.w ) / 2;
		}
	}

	/* Groesste Zoomstufe: die Geodaten haben den Massstab 1:10 Mio. */
	var MIN_W = function () { return HEIM.w / 8; };

	function klemmenAuf( a ) {
		a.w = Math.min( HEIM.w, Math.max( MIN_W(), a.w ) );
		a.h = a.w / ASP;
		a.x = Math.min( X1 - a.w, Math.max( X0, a.x ) );
		a.y = Math.min( Y1 - a.h, Math.max( Y0, a.y ) );
		return a;
	}
	function klemmen() { klemmenAuf( vb ); }

	function ausschnittUm( xs, ys, rand ) {
		var x0 = Math.min.apply( null, xs ), x1 = Math.max.apply( null, xs );
		var y0 = Math.min.apply( null, ys ), y1 = Math.max.apply( null, ys );
		var w = Math.max( x1 - x0, 0.0001 ), h = Math.max( y1 - y0, 0.0001 );
		var rx = w * rand + 0.6, ry = h * rand + 0.6;
		x0 -= rx; x1 += rx; y0 -= ry; y1 += ry;
		w = x1 - x0; h = y1 - y0;
		var cx = ( x0 + x1 ) / 2, cy = ( y0 + y1 ) / 2;
		if ( w / h > ASP ) { h = w / ASP; } else { w = h * ASP; }
		return klemmenAuf( { x: cx - w / 2, y: cy - h / 2, w: w, h: h } );
	}

	/* Startansicht: Schwerpunkt der Berichte (10.-90. Perzentil je Achse). */
	function startAusschnitt() {
		if ( ! PUNKTE.length ) { return klemmenAuf( { x: HEIM.x, y: HEIM.y, w: HEIM.w, h: HEIM.h } ); }
		var xs = PUNKTE.map( function ( p ) { return px( p.lon ); } ).sort( function ( a, b ) { return a - b; } );
		var ys = PUNKTE.map( function ( p ) { return py( p.lat ); } ).sort( function ( a, b ) { return a - b; } );
		var q = function ( arr, f ) { return arr[ Math.min( arr.length - 1, Math.max( 0, Math.round( ( arr.length - 1 ) * f ) ) ) ]; };
		return ausschnittUm( [ q( xs, .1 ), q( xs, .9 ) ], [ q( ys, .1 ), q( ys, .9 ) ], .12 );
	}

	/* Sanfter Uebergang; jedes Zwischenbild ist Stufe a, am Ende Stufe b. */
	var animation = null;
	function fahreZu( ziel, danach ) {
		ziel = klemmenAuf( { x: ziel.x, y: ziel.y, w: ziel.w, h: ziel.h } );
		if ( animation ) { cancelAnimationFrame( animation ); animation = null; }
		/* Ohne Bewegung: reduzierte Bewegung gewuenscht oder Seite nicht
		   sichtbar (dann laeuft requestAnimationFrame nicht). */
		if ( RUHIG || document.hidden ) {
			vb = ziel; anwenden(); if ( danach ) { danach(); } return;
		}
		var von = { x: vb.x, y: vb.y, w: vb.w, h: vb.h }, t0 = null, DAUER = 420;
		function schritt( t ) {
			if ( t0 === null ) { t0 = t; }
			var k = Math.min( 1, ( t - t0 ) / DAUER );
			var e = k < .5 ? 4 * k * k * k : 1 - Math.pow( -2 * k + 2, 3 ) / 2;
			var w = Math.exp( Math.log( von.w ) + ( Math.log( ziel.w ) - Math.log( von.w ) ) * e );
			var cx = ( von.x + von.w / 2 ) + ( ( ziel.x + ziel.w / 2 ) - ( von.x + von.w / 2 ) ) * e;
			var cy = ( von.y + von.h / 2 ) + ( ( ziel.y + ziel.h / 2 ) - ( von.y + von.h / 2 ) ) * e;
			vb = klemmenAuf( { x: cx - w / 2, y: cy - w / ASP / 2, w: w, h: w / ASP } );
			if ( k < 1 ) { bild(); animation = requestAnimationFrame( schritt ); }
			else { fertig(); }
		}
		var erledigt = false;
		function fertig() {
			if ( erledigt ) { return; }
			erledigt = true;
			clearTimeout( notfall );
			if ( animation ) { cancelAnimationFrame( animation ); }
			animation = null;
			vb = ziel; anwenden(); if ( danach ) { danach(); }
		}
		/* Sicherheitsnetz: liefert der Browser keine Bilder (gedrosselter
		   oder verdeckter Tab), endet der Uebergang trotzdem am Ziel. */
		var notfall = setTimeout( fertig, DAUER + 250 );
		animation = requestAnimationFrame( schritt );
	}

	function zoomUm( faktor, ankerX, ankerY, sanft ) {
		masse();
		var ax = ankerX === undefined ? BW / 2 : ankerX;
		var ay = ankerY === undefined ? BH / 2 : ankerY;
		var wx = vb.x + ( ax / BW ) * vb.w;
		var wy = vb.y + ( ay / BH ) * vb.h;
		var w  = Math.min( HEIM.w, Math.max( MIN_W(), vb.w / faktor ) );
		var echt = vb.w / w;
		var ziel = { x: wx - ( wx - vb.x ) / echt, y: wy - ( wy - vb.y ) / echt, w: w, h: w / ASP };
		kachelSchliessen();
		if ( sanft ) { fahreZu( ziel ); } else { vb = klemmenAuf( ziel ); bewegen(); }
	}

	/* ---------- Hinweis „Strg + Mausrad" / „zwei Finger" ---------- */
	var hinweis = document.createElement( "div" );
	hinweis.className = "iz-reise-hinweisbox";
	hinweis.setAttribute( "aria-hidden", "true" );
	buehne.appendChild( hinweis );
	var hinweisTimer = 0;
	var MAC = /Mac|iPhone|iPad/.test( navigator.platform || navigator.userAgent );
	function hinweisZeigen( text ) {
		hinweis.textContent = text;
		hinweis.classList.add( "iz-reise-hinweisbox--an" );
		clearTimeout( hinweisTimer );
		hinweisTimer = setTimeout( function () { hinweis.classList.remove( "iz-reise-hinweisbox--an" ); }, 1400 );
	}

	/* ---------- Mausrad: kapert die Seite NICHT ----------
	   Gezoomt wird nur mit Strg/⌘ (auch Trackpad-Zwei-Finger-Spreizen,
	   das der Browser als Strg+Rad meldet) oder nachdem in die Karte
	   geklickt wurde, bis der Zeiger die Karte verlaesst. Sonst scrollt die
	   Seite wie gewohnt. Ueber der Vorschau scrollt immer deren Liste. */
	var radAktiv = false;
	buehne.addEventListener( "wheel", function ( e ) {
		if ( e.target.closest( ".iz-reise-kachel" ) ) { return; }
		if ( ! ( e.ctrlKey || e.metaKey || radAktiv ) ) {
			hinweisZeigen( MAC ? "To zoom, use ⌘ + scroll wheel – or click the map first" : "To zoom, use Ctrl + scroll wheel – or click the map first" );
			return;
		}
		e.preventDefault();
		var d = e.deltaY * ( e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1 );
		d = Math.max( -120, Math.min( 120, d ) );
		var r = buehne.getBoundingClientRect();
		zoomUm( Math.exp( -d * 0.0022 ), e.clientX - r.left, e.clientY - r.top, false );
	}, { passive: false } );
	buehne.addEventListener( "pointerleave", function ( e ) { if ( e.pointerType === "mouse" ) { radAktiv = false; } } );

	/* ---------- Maus und Stift: Ziehen verschiebt ----------
	   Finger laufen ueber die Touch-Ereignisse unten (ein Finger scrollt
	   die Seite, zwei Finger bewegen die Karte). */
	var ziehen = null;
	buehne.addEventListener( "pointerdown", function ( e ) {
		if ( e.pointerType === "touch" ) { return; }
		if ( e.target.closest( ".iz-reise-marker,.iz-reise-kachel,.iz-reise-steuer,.iz-reise-filter" ) ) { return; }
		if ( e.button !== 0 ) { return; }
		radAktiv = true;
		kachelSchliessen();
		try { buehne.setPointerCapture( e.pointerId ); } catch ( f ) { /* ohne Fang weiter */ }
		ziehen = { id: e.pointerId, x: e.clientX, y: e.clientY };
		buehne.classList.add( "iz-reise-greift" );
	} );
	buehne.addEventListener( "pointermove", function ( e ) {
		if ( ! ziehen || e.pointerId !== ziehen.id ) { return; }
		vb.x -= ( e.clientX - ziehen.x ) / BW * vb.w;
		vb.y -= ( e.clientY - ziehen.y ) / BH * vb.h;
		ziehen.x = e.clientX; ziehen.y = e.clientY;
		klemmen(); bewegen();
	} );
	function ziehenEnde( e ) {
		if ( ! ziehen || e.pointerId !== ziehen.id ) { return; }
		ziehen = null;
		buehne.classList.remove( "iz-reise-greift" );
	}
	buehne.addEventListener( "pointerup", ziehenEnde );
	buehne.addEventListener( "pointercancel", ziehenEnde );

	/* ---------- Finger: zwei Finger verschieben und zoomen ---------- */
	var pinch = null, einFinger = null;
	function mitte( t, r ) { return { x: ( t[0].clientX + t[1].clientX ) / 2 - r.left, y: ( t[0].clientY + t[1].clientY ) / 2 - r.top }; }
	function abstand( t ) { return Math.hypot( t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY ); }
	buehne.addEventListener( "touchstart", function ( e ) {
		if ( e.target.closest( ".iz-reise-kachel,.iz-reise-steuer,.iz-reise-filter" ) ) { return; }
		if ( e.touches.length === 2 ) {
			e.preventDefault();
			kachelSchliessen();
			masse();
			var r = buehne.getBoundingClientRect(), m = mitte( e.touches, r );
			pinch = {
				d: abstand( e.touches ) || 1,
				wx: vb.x + m.x / BW * vb.w, wy: vb.y + m.y / BH * vb.h, w: vb.w
			};
			einFinger = null;
		} else if ( e.touches.length === 1 ) {
			einFinger = { x: e.touches[0].clientX, y: e.touches[0].clientY, gezeigt: false };
		}
	}, { passive: false } );
	buehne.addEventListener( "touchmove", function ( e ) {
		if ( pinch && e.touches.length === 2 ) {
			e.preventDefault();
			var r = buehne.getBoundingClientRect(), m = mitte( e.touches, r );
			var w = Math.min( HEIM.w, Math.max( MIN_W(), pinch.w * pinch.d / ( abstand( e.touches ) || 1 ) ) );
			vb = klemmenAuf( { x: pinch.wx - m.x / BW * w, y: pinch.wy - m.y / BH * ( w / ASP ), w: w, h: w / ASP } );
			bewegen();
		} else if ( einFinger && e.touches.length === 1 && ! einFinger.gezeigt ) {
			if ( Math.abs( e.touches[0].clientY - einFinger.y ) + Math.abs( e.touches[0].clientX - einFinger.x ) > 24 ) {
				einFinger.gezeigt = true;
				hinweisZeigen( "Use two fingers to move and zoom the map" );
			}
		}
	}, { passive: false } );
	buehne.addEventListener( "touchend", function ( e ) {
		if ( e.touches.length < 2 ) { pinch = null; }
		if ( e.touches.length === 0 ) { einFinger = null; }
	} );
	buehne.addEventListener( "touchcancel", function () { pinch = null; einFinger = null; } );

	function knopf( id, tun ) {
		var b = document.getElementById( id );
		if ( b ) { b.addEventListener( "click", tun ); }
	}
	knopf( "iz-reise-zoom-ein", function () { zoomUm( 1.6, undefined, undefined, true ); } );
	knopf( "iz-reise-zoom-aus", function () { zoomUm( 1 / 1.6, undefined, undefined, true ); } );
	knopf( "iz-reise-zoom-reset", function () { alleLaender( false ); } );

	buehne.tabIndex = 0;
	/* Rueckfall fuer Browser ohne overflow: clip - die Buehne scrollt nie. */
	buehne.addEventListener( "scroll", function () {
		if ( buehne.scrollLeft || buehne.scrollTop ) { buehne.scrollLeft = 0; buehne.scrollTop = 0; }
	} );
	buehne.addEventListener( "keydown", function ( e ) {
		if ( e.target !== buehne ) { return; }
		var s = vb.w * 0.12;
		var t = { ArrowLeft: [ -s, 0 ], ArrowRight: [ s, 0 ], ArrowUp: [ 0, -s ], ArrowDown: [ 0, s ] }[ e.key ];
		if ( t ) { e.preventDefault(); vb.x += t[0]; vb.y += t[1]; klemmen(); bewegen(); return; }
		if ( e.key === "+" || e.key === "=" ) { e.preventDefault(); zoomUm( 1.5, undefined, undefined, true ); }
		if ( e.key === "-" || e.key === "_" ) { e.preventDefault(); zoomUm( 1 / 1.5, undefined, undefined, true ); }
	} );

	/* ==========================================================
	   5. Orte und Markierungen

	   ⟲ 2026-10-27 (Rueckmeldung: „die Zahlen darauf finde ich komisch"):
	   Keine Zahlenkreise mehr. Drei ruhige Zeichen:
	     - Ort mit einem Bericht:   feiner roter Punkt mit hellem Rand
	     - Ort mit mehreren:        derselbe Punkt, etwas groesser, mit
	                                feinem Ring (Groessenstufe statt Zahl)
	     - Buendel nah beieinander  drei kleine Punkte; Antippen zoomt
	       liegender Orte:          hinein, Darueberfahren zeigt die Orte
	   Die Anzahl steht nur als Text in der Vorschau und fuer
	   Vorleseprogramme.
	   ========================================================== */

	function textKnoten( tag, klasse, inhalt ) {
		var e = document.createElement( tag );
		if ( klasse ) { e.className = klasse; }
		if ( inhalt !== null && inhalt !== undefined ) { e.textContent = inhalt; }
		return e;
	}

	function artFeld( kennung, feld, rueckfall ) {
		if ( kennung && ARTEN[ kennung ] && ARTEN[ kennung ][ feld ] ) {
			return ARTEN[ kennung ][ feld ];
		}
		return rueckfall;
	}

	function ortsname( p ) {
		if ( p.ortsname ) { return p.ortsname; }
		var n = p.ort || "";
		return n ? n.charAt( 0 ).toUpperCase() + n.slice( 1 ) : "";
	}

	function anzahlText( n, art ) {
		return n === 1 ? "1 " + artFeld( art, "name", "entry" ) : n + " " + artFeld( art, "name_mehrzahl", "entries" );
	}

	/* ORTE: Punkte an derselben Stelle (bis ~5 km - Tirana und
	   Skanderbegplatz, Kairo und die Totenstadt) sind EIN Ort. Ein Bericht,
	   der dort zwei Schlagwoerter traegt, steht nur einmal darin. */
	var ORTE = [];
	var FILTER = null;   /* Landname oder null = alle Laender */
	var ORT_NACH_SCHLUESSEL = {};
	( function () {
		PUNKTE.forEach( function ( p ) {
			var ziel = null, i;
			for ( i = 0; i < ORTE.length; i++ ) {
				if ( Math.abs( ORTE[i].lat - p.lat ) < .05 && Math.abs( ORTE[i].lon - p.lon ) < .05 ) { ziel = ORTE[i]; break; }
			}
			if ( ! ziel ) {
				ziel = { nr: ORTE.length, lat: p.lat, lon: p.lon, land: p.land || "", namen: [], eintraege: [], gesehen: {}, art: p.art || "" };
				ORTE.push( ziel );
			}
			var n = ortsname( p );
			if ( n && ziel.namen.indexOf( n ) < 0 ) { ziel.namen.push( n ); }
			var k = p.url || p.id;
			if ( ! ziel.gesehen[ k ] ) { ziel.gesehen[ k ] = true; ziel.eintraege.push( p ); }
			if ( ( p.art || "" ) !== ziel.art ) { ziel.art = ""; }
			ORT_NACH_SCHLUESSEL[ p.lat + "," + p.lon ] = ziel;
		} );
		ORTE.forEach( function ( o ) { o.name = o.namen.join( " · " ); } );
	} )();

	function bildschirm( lon, lat ) {
		return {
			x: ( px( lon ) - vb.x ) / vb.w * BW,
			y: ( py( lat ) - vb.y ) / vb.h * BH
		};
	}

	/* Orte, die sich auf der aktuellen Stufe zu nahe kommen, werden zu einem
	   Buendel; Hineinzoomen trennt sie. */
	function buendeln() {
		var r = { width: BW, height: BH };
		var ABSTAND = 22, gruppen = [];
		ORTE.forEach( function ( o ) {
			var s = bildschirm( o.lon, o.lat );
			if ( FILTER !== null && o.land !== FILTER ) { return; }   /* Laenderfilter: andere Laender ausgeblendet */
			if ( s.x < -40 || s.y < -40 || s.x > r.width + 40 || s.y > r.height + 40 ) { return; }
			var ziel = null, i;
			for ( i = 0; i < gruppen.length; i++ ) {
				if ( Math.hypot( gruppen[i].x - s.x, gruppen[i].y - s.y ) < ABSTAND ) { ziel = gruppen[i]; break; }
			}
			if ( ziel ) {
				ziel.orte.push( o );
				ziel.n += o.eintraege.length;
				/* Lage: gewichtet nach Berichten - das Zeichen sitzt beim Schwerpunkt. */
				ziel.x = ( ziel.x * ( ziel.n - o.eintraege.length ) + s.x * o.eintraege.length ) / ziel.n;
				ziel.y = ( ziel.y * ( ziel.n - o.eintraege.length ) + s.y * o.eintraege.length ) / ziel.n;
			} else {
				gruppen.push( { x: s.x, y: s.y, orte: [ o ], n: o.eintraege.length } );
			}
		} );
		return gruppen;
	}

	var offen = null;            /* { typ: "ort"|"buendel", schluessel } */
	var offenKnopf = null;
	var gepinnt = false;

	/* ⟲ 2026-10-27 (3): Darueberfahren oeffnet KEINE Vorschau mehr - es
	   zeigt nur ein kleines Namensschild. Die Vorschau oeffnet sich nur per
	   Klick/Tippen/Eingabetaste und bleibt offen, bis sie geschlossen wird
	   (Knopf, Esc, Klick daneben). Vorher schloss/wechselte sie beim
	   Weiterfahren der Maus, die Liste war so kaum zu scrollen. */
	var tipp = document.createElement( "div" );
	tipp.className = "iz-reise-tipp";
	tipp.setAttribute( "aria-hidden", "true" );
	tipp.hidden = true;
	buehne.appendChild( tipp );
	function tippZeigen( b, text ) {
		if ( offen ) { return; }
		tipp.textContent = text;
		tipp.hidden = false;
		tipp.style.transform = "translate(" + b._x + "px," + ( b._y - 18 ) + "px) translate(-50%,-100%)";
	}
	function tippWeg() { tipp.hidden = true; }

	/* Lage eines Zeichens aus seinen Kartenkoordinaten - ohne Neubau. */
	function setzen( b ) {
		b._x = ( b._wx - vb.x ) / vb.w * BW;
		b._y = ( b._wy - vb.y ) / vb.h * BH;
		b.style.transform = "translate(" + b._x.toFixed( 1 ) + "px," + b._y.toFixed( 1 ) + "px)";
	}
	function markerVerschieben() {
		var alle = markerEbene.children, i;
		for ( i = 0; i < alle.length; i++ ) { setzen( alle[i] ); }
		tippWeg();
	}

	function schluesselBuendel( g ) { return g.orte.map( function ( o ) { return o.nr; } ).join( "-" ); }

	function markerZeichnen() {
		var warOffen = offen;
		/* Fokus ueber den Neubau retten (Tastaturbedienung). */
		var fa = document.activeElement, fokusKey = null;
		if ( fa && fa.parentNode === markerEbene ) { fokusKey = fa.dataset.schluessel; }
		markerEbene.textContent = "";
		offenKnopf = null;
		buendeln().forEach( function ( g ) {
			var b = document.createElement( "button" );
			b.type = "button";
			b._wx = vb.x + g.x / BW * vb.w;
			b._wy = vb.y + g.y / BH * vb.h;
			setzen( b );
			b.setAttribute( "aria-expanded", "false" );

			if ( g.orte.length === 1 ) {
				var o = g.orte[0];
				b.className = "iz-reise-marker iz-reise-marker--ort" + ( o.eintraege.length > 1 ? " iz-reise-marker--mehr" : "" );
				if ( o.art ) { b.className += " iz-reise-marker--" + o.art; b.dataset.art = o.art; }
				b.dataset.ort = o.nr;
				b.dataset.schluessel = "o" + o.nr;
				b.setAttribute( "aria-label", o.name + ", " + anzahlText( o.eintraege.length, o.art ) + ". Open preview." );
				b.addEventListener( "mouseenter", function () { tippZeigen( b, o.name + " · " + anzahlText( o.eintraege.length, o.art ) ); } );
				b.addEventListener( "mouseleave", tippWeg );
				b.addEventListener( "click", function ( ev ) {
					ev.stopPropagation();
					tippWeg();
					if ( offen && offen.typ === "ort" && offen.schluessel === o.nr ) { kachelSchliessen(); return; }
					ortOeffnen( o, b, true );
				} );
				markerEbene.appendChild( b );
				if ( warOffen && warOffen.typ === "ort" && warOffen.schluessel === o.nr ) { offenKnopf = b; b.setAttribute( "aria-expanded", "true" ); }
			} else {
				b.className = "iz-reise-marker iz-reise-marker--buendel";
				b.dataset.schluessel = "b" + schluesselBuendel( g );
				var namen = g.orte.map( function ( x ) { return x.name; } );
				b.setAttribute( "aria-label", "Several places: " + namen.join( ", " ) + ". Open to zoom in." );
				b.addEventListener( "mouseenter", function () { tippZeigen( b, namen.join( " · " ) ); } );
				b.addEventListener( "mouseleave", tippWeg );
				b.addEventListener( "click", function ( ev ) {
					ev.stopPropagation();
					tippWeg();
					buendelAufloesen( g, b );
				} );
				markerEbene.appendChild( b );
				if ( warOffen && warOffen.typ === "buendel" && warOffen.schluessel === schluesselBuendel( g ) ) { offenKnopf = b; }
			}
		} );
		/* Ist der geoeffnete Ort nach dem Neuzeichnen nicht mehr einzeln da
		   (verschoben, gebuendelt), schliesst die Vorschau. */
		if ( fokusKey ) {
			var neu = markerEbene.querySelector( '[data-schluessel="' + fokusKey + '"]' );
			( neu || buehne ).focus( { preventScroll: true } );
		}
		if ( warOffen && ! offenKnopf ) { kachelSchliessen(); }
		else if ( offenKnopf ) { positionieren( offenKnopf ); }
	}

	/* Buendel antippen: so weit hineinzoomen, dass seine Orte getrennt
	   stehen. Geht das nicht mehr (groesste Stufe), zeigt es die Liste der
	   Orte. */
	function buendelAufloesen( g, b ) {
		if ( vb.w <= MIN_W() * 1.01 ) { buendelOeffnen( g, b, true ); return; }
		/* Nur so weit hinein, dass das engste Paar rund 46 px auseinander
		   steht - nicht bis zur groessten Stufe. */
		var pts = g.orte.map( function ( o ) { return bildschirm( o.lon, o.lat ); } );
		var dmin = 1e9, i, j;
		for ( i = 0; i < pts.length; i++ ) {
			for ( j = i + 1; j < pts.length; j++ ) {
				dmin = Math.min( dmin, Math.hypot( pts[i].x - pts[j].x, pts[i].y - pts[j].y ) );
			}
		}
		var faktor = Math.min( 8, Math.max( 1.6, 46 / Math.max( dmin, 1 ) ) );
		var cx = 0, cy = 0;
		g.orte.forEach( function ( o ) { cx += px( o.lon ); cy += py( o.lat ); } );
		cx /= g.orte.length; cy /= g.orte.length;
		var w = Math.max( MIN_W(), vb.w / faktor );
		kachelSchliessen();
		fahreZu( { x: cx - w / 2, y: cy - w / ASP / 2, w: w, h: w / ASP }, function () {
			if ( statusText ) { statusText.textContent = "Zoomed in: " + g.orte.map( function ( o ) { return o.name; } ).join( ", " ); }
		} );
	}

	/* ---------- Vorschau ---------- */


	function kachelVorbereiten( k, typ, schluessel, pinnen ) {
		tippWeg();
		offen = { typ: typ, schluessel: schluessel };
		gepinnt = !! pinnen;
		kachel.textContent = "";
		kachel.className = "iz-reise-kachel";
		Array.prototype.forEach.call(
			markerEbene.querySelectorAll( ".iz-reise-marker" ),
			function ( m ) { m.setAttribute( "aria-expanded", "false" ); m.classList.remove( "iz-reise-marker--aktiv" ); }
		);
		offenKnopf = k || null;
		if ( k ) { k.setAttribute( "aria-expanded", "true" ); k.classList.add( "iz-reise-marker--aktiv" ); }
	}

	function kopf( titel, unterzeile ) {
		var h = textKnoten( "div", "iz-reise-kachel__kopf" );
		var t = textKnoten( "p", "iz-reise-kachel__ort", titel );
		t.id = "iz-reise-kachel-titel";
		h.appendChild( t );
		if ( unterzeile ) { h.appendChild( textKnoten( "p", "iz-reise-kachel__anzahl", unterzeile ) ); }
		var zu = textKnoten( "button", "iz-reise-kachel__zu" );
		zu.type = "button";
		zu.setAttribute( "aria-label", "Close preview" );
		zu.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.5"/></svg>';
		zu.addEventListener( "click", function () { var k = offenKnopf; kachelSchliessen(); if ( k ) { k.focus(); } } );
		h.appendChild( zu );
		return h;
	}

	function ortOeffnen( o, k, pinnen ) {
		kachelVorbereiten( k, "ort", o.nr, pinnen );
		var n = o.eintraege.length;

		if ( n === 1 ) {
			var p = o.eintraege[0];
			kachel.classList.add( "iz-reise-kachel--einzel" );
			kachel.appendChild( kopf( o.name, null ) );
			var a = document.createElement( p.url ? "a" : "div" );
			a.className = "iz-reise-kachel__beitrag";
			if ( p.url ) { a.href = p.url; }
			if ( p.bild ) {
				var img = document.createElement( "img" );
				img.className = "iz-reise-kachel__bild";
				img.src = p.bild; img.alt = ""; img.decoding = "async";
				a.appendChild( img );
			}
			var inhalt = textKnoten( "div", "iz-reise-kachel__inhalt" );
			inhalt.appendChild( textKnoten( "h3", "iz-reise-kachel__titel", p.kurz || p.titel ) );
			if ( p.anriss ) { inhalt.appendChild( textKnoten( "p", "iz-reise-kachel__text", p.anriss ) ); }
			var fuss = textKnoten( "p", "iz-reise-kachel__fuss" );
			if ( p.datum ) { fuss.appendChild( textKnoten( "span", "iz-reise-kachel__datum", p.datum ) ); }
			if ( p.url ) { fuss.appendChild( textKnoten( "span", "iz-reise-kachel__mehr", artFeld( p.art, "mehr_text", "Read the report" ) ) ); }
			inhalt.appendChild( fuss );
			a.appendChild( inhalt );
			kachel.appendChild( a );
		} else {
			kachel.classList.add( "iz-reise-kachel--liste" );
			kachel.appendChild( kopf( o.name, anzahlText( n, o.art ) ) );
			var ul = textKnoten( "ul", "iz-reise-kachel__liste" );
			o.eintraege.forEach( function ( p ) {
				var li = document.createElement( "li" );
				var a = document.createElement( p.url ? "a" : "div" );
				a.className = "iz-reise-kachel__zeile";
				if ( p.url ) { a.href = p.url; }
				if ( p.daumen || p.bild ) {
					var img = document.createElement( "img" );
					img.className = "iz-reise-kachel__daumen";
					img.src = p.daumen || p.bild; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
					a.appendChild( img );
				} else {
					a.appendChild( textKnoten( "span", "iz-reise-kachel__daumen" ) );
				}
				var t = textKnoten( "span", "iz-reise-kachel__zeilentext" );
				t.appendChild( textKnoten( "span", "iz-reise-kachel__zeilentitel", p.kurz || p.titel ) );
				if ( p.datum ) { t.appendChild( textKnoten( "span", "iz-reise-kachel__datum", p.datum ) ); }
				a.appendChild( t );
				li.appendChild( a );
				ul.appendChild( li );
			} );
			kachel.appendChild( ul );
		}
		zeigen( k, o.name );
	}

	function buendelOeffnen( g, k, pinnen ) {
		kachelVorbereiten( k, "buendel", schluesselBuendel( g ), pinnen );
		kachel.classList.add( "iz-reise-kachel--buendel" );
		kachel.appendChild( kopf( "Several places", anzahlText( g.n, g.orte[0].art ) ) );
		var ul = textKnoten( "ul", "iz-reise-kachel__orte" );
		g.orte.slice().sort( function ( a, b ) { return b.eintraege.length - a.eintraege.length; } ).forEach( function ( o ) {
			var li = document.createElement( "li" );
			var b = textKnoten( "button", "iz-reise-kachel__ortknopf" );
			b.type = "button";
			b.appendChild( textKnoten( "span", "iz-reise-kachel__ortname", o.name ) );
			b.appendChild( textKnoten( "span", "iz-reise-kachel__ortzahl", anzahlText( o.eintraege.length, o.art ) ) );
			b.addEventListener( "click", function () { ortAufKarte( o, true ); } );
			li.appendChild( b );
			ul.appendChild( li );
		} );
		kachel.appendChild( ul );
		zeigen( k, "Several places" );
	}

	function zeigen( k, name ) {
		kachel.hidden = false;
		positionieren( k );
		/* 2026-10-28 (Meldung Christian, iPhone): Die Vorschau sitzt am Telefon am unteren
		   Rand der Karte und rutschte hinter die Adressleiste. Seite so weit schieben, dass
		   ihr unterer Rand im sichtbaren Bereich liegt (visualViewport kennt die Leisten). */
		if ( window.matchMedia( "(max-width:700px)" ).matches ) {
			var vv = window.visualViewport, sichtUnten = ( vv ? vv.height : window.innerHeight ) - 12;
			/* Am unteren Rand der Buehne messen, nicht an der Vorschau: deren Bild laedt spaeter und macht sie noch hoeher. */
			var ueber = buehne.getBoundingClientRect().bottom - sichtUnten;
			if ( ueber > 0 ) { window.scrollBy( { top: ueber, behavior: RUHIG ? "auto" : "smooth" } ); }
		}
		if ( statusText ) { statusText.textContent = "Preview opened: " + name; }
		/* Tastatur: Fokus in die Vorschau (erster Eintrag); Maus und Finger
		   lassen ihn, wo er ist. */
		if ( tastatur ) {
			var erstes = kachel.querySelector( "a,button:not(.iz-reise-kachel__zu)" );
			if ( erstes ) { erstes.focus( { preventScroll: true } ); }
		}
	}

	/* Tastatur erkennen: Fokus in die Vorschau nur dann verschieben. */
	var tastatur = false;
	document.addEventListener( "keydown", function () { tastatur = true; }, true );
	document.addEventListener( "pointerdown", function () { tastatur = false; }, true );

	/* Die Vorschau bleibt in der Buehne. Mobil: Leiste am unteren Rand (CSS). */
	function positionieren( k ) {
		if ( ! k || kachel.hidden ) { return; }
		if ( window.matchMedia( "(max-width:700px)" ).matches ) { kachel.style.left = ""; kachel.style.top = ""; return; }
		var r = buehne.getBoundingClientRect();
		var m = kachel.getBoundingClientRect();
		var mx = k._x, my = k._y;
		var x = mx - m.width / 2;
		var y = my - m.height - 18;
		if ( y < 8 ) { y = my + 18; }
		x = Math.max( 8, Math.min( r.width  - m.width  - 8, x ) );
		y = Math.max( 8, Math.min( r.height - m.height - 8, y ) );
		kachel.style.left = x + "px";
		kachel.style.top  = y + "px";
	}

	function kachelSchliessen() {
		if ( ! offen ) { return; }
		offen = null; gepinnt = false; offenKnopf = null;
		kachel.hidden = true;
		kachel.textContent = "";
		Array.prototype.forEach.call(
			markerEbene.querySelectorAll( ".iz-reise-marker" ),
			function ( m ) { m.setAttribute( "aria-expanded", "false" ); m.classList.remove( "iz-reise-marker--aktiv" ); }
		);
		if ( statusText ) { statusText.textContent = "Preview closed."; }
	}

	document.addEventListener( "pointerdown", function ( e ) {
		if ( offen && ! e.target.closest( ".iz-reise-marker,.iz-reise-kachel,.iz-reise-zeigen" ) ) { kachelSchliessen(); }
	} );
	document.addEventListener( "keydown", function ( e ) {
		if ( e.key === "Escape" && offen ) {
			var k = offenKnopf;
			kachelSchliessen();
			( k || buehne ).focus();
		}
	} );

	/* ==========================================================
	   6. Liste -> Karte: „Auf der Karte zeigen"
	   ========================================================== */

	/* Einen Ort so heranholen, dass er einzeln steht, dann seine Vorschau
	   oeffnen. */
	function ortAufKarte( o, sanft ) {
		kachelSchliessen();
		var w = Math.min( vb.w, START ? START.w / 2.2 : HEIM.w / 4 );
		function versuch( w, runde ) {
			var ziel = { x: px( o.lon ) - w / 2, y: py( o.lat ) - w / ASP / 2, w: w, h: w / ASP };
			fahreZu( ziel, function () {
				var b = markerEbene.querySelector( '.iz-reise-marker--ort[data-ort="' + o.nr + '"]' );
				if ( b ) { ortOeffnen( o, b, true ); b.focus( { preventScroll: true } ); return; }
				if ( runde < 4 && w > MIN_W() * 1.01 ) { versuch( Math.max( MIN_W(), w / 2.2 ), runde + 1 ); return; }
				/* Auch auf groesster Stufe gebuendelt: Vorschau am Buendel. */
				var naechster = null, best = 1e9;
				Array.prototype.forEach.call( markerEbene.querySelectorAll( ".iz-reise-marker" ), function ( m ) {
					var s = bildschirm( o.lon, o.lat );
					var d = Math.hypot( m._x - s.x, m._y - s.y );
					if ( d < best ) { best = d; naechster = m; }
				} );
				ortOeffnen( o, naechster, true );
			} );
		}
		versuch( w, 0 );
	}

	function zurBuehne( danach ) {
		var r = buehne.getBoundingClientRect();
		var sichtbar = r.top >= -10 && r.bottom <= window.innerHeight + 10;
		if ( sichtbar ) { danach(); return; }
		buehne.scrollIntoView( { behavior: RUHIG ? "auto" : "smooth", block: "center" } );
		setTimeout( function () {
			/* Rueckfall, falls sanftes Scrollen nicht lief. */
			var r2 = buehne.getBoundingClientRect();
			if ( r2.top < -10 || r2.bottom > window.innerHeight + 10 ) { buehne.scrollIntoView( { block: "center" } ); }
			danach();
		}, RUHIG ? 0 : 450 );
	}

	/* ==========================================================
	   6a. Laenderfilter (⟲ 2026-10-27, Wunsch Christian): Ein Land
	       anklicken -> die Karte zoomt sanft auf seine Orte und zeigt nur
	       diese. „Alle Länder zeigen" setzt zurueck.
	   ========================================================== */
	var filterLeiste = document.createElement( "div" );
	filterLeiste.className = "iz-reise-filter";
	filterLeiste.hidden = true;
	var filterName = textKnoten( "span", "iz-reise-filter__name" );
	var filterKnopf = textKnoten( "button", "iz-reise-filter__alle" );
	filterKnopf.type = "button";
	filterKnopf.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.5"/></svg>';
	filterKnopf.appendChild( textKnoten( "span", null, "Show all countries" ) );
	filterKnopf.addEventListener( "click", function () { alleLaender( true ); } );
	filterLeiste.appendChild( filterName );
	filterLeiste.appendChild( filterKnopf );
	buehne.appendChild( filterLeiste );

	function orteDesLandes( land ) {
		return ORTE.filter( function ( o ) { return o.land === land; } );
	}

	function landZeigen( land, scrollen ) {
		var orte = orteDesLandes( land );
		if ( ! orte.length ) { return; }
		bewegt = true;
		function tun() {
			kachelSchliessen();
			FILTER = land;
			filterName.textContent = land || "Other places";
			filterLeiste.hidden = false;
			markerZeichnen();
			var ziel = ausschnittUm(
				orte.map( function ( o ) { return px( o.lon ); } ),
				orte.map( function ( o ) { return py( o.lat ); } ), .25
			);
			/* Kleine Laender (Bosnien) nicht bis zur groessten Stufe: dort
			   werden die Kuesten der 1:10-Mio.-Daten eckig. */
			var minW = HEIM.w / 4.5;
			if ( ziel.w < minW ) {
				var mx = ziel.x + ziel.w / 2, my = ziel.y + ziel.h / 2;
				ziel = { x: mx - minW / 2, y: my - minW / ASP / 2, w: minW, h: minW / ASP };
			}
			fahreZu( ziel );
			var n = 0;
			orte.forEach( function ( o ) { n += o.eintraege.length; } );
			if ( statusText ) { statusText.textContent = "Map shows only " + ( land || "other places" ) + ": " + orte.length + ( orte.length === 1 ? " place." : " places." ); }
		}
		if ( scrollen ) { zurBuehne( tun ); } else { tun(); }
	}

	function alleLaender( fokus ) {
		var war = FILTER !== null;
		FILTER = null;
		filterLeiste.hidden = true;
		kachelSchliessen();
		markerZeichnen();
		fahreZu( START || HEIM );
		if ( war && statusText ) { statusText.textContent = "Map shows all countries again."; }
		if ( fokus ) { buehne.focus( { preventScroll: true } ); }
	}

	main.classList.add( "iz-reise--js" );
	Array.prototype.forEach.call( document.querySelectorAll( ".iz-reise-zeigen" ), function ( b ) {
		b.addEventListener( "click", function ( e ) {
			e.preventDefault();
			if ( b.dataset.ort ) {
				var o = ORT_NACH_SCHLUESSEL[ b.dataset.ort ];
				if ( ! o ) { return; }
				/* Ein Eintrag zeigt sein Land mit: Filter auf dessen Land. */
				FILTER = o.land;
				filterName.textContent = o.land || "Other places";
				filterLeiste.hidden = false;
				zurBuehne( function () { ortAufKarte( o, true ); } );
				return;
			}
			if ( b.hasAttribute( "data-land" ) ) {
				landZeigen( b.getAttribute( "data-land" ), true );
			}
		} );
	} );

	/* Ein Land in der Liste aufklappen = dieses Land auf der Karte;
	   zuklappen des gefilterten Landes = wieder alle. Kein Sprung der Seite
	   (der Leser liest gerade die Liste) - der Knopf „… auf der Karte
	   zeigen" fuehrt dagegen zur Karte. Klick statt „toggle", weil das
	   anfangs offene Land sonst schon beim Laden filtern wuerde. */
	Array.prototype.forEach.call( document.querySelectorAll( "details.iz-reise-land[data-land]" ), function ( d ) {
		var s = d.querySelector( "summary" );
		if ( ! s ) { return; }
		s.addEventListener( "click", function () {
			setTimeout( function () {
				var land = d.getAttribute( "data-land" );
				if ( d.open ) { landZeigen( land, false ); }
				else if ( FILTER === land ) { alleLaender( false ); }
			}, 0 );
		} );
	} );

	/* ==========================================================
	   7. Start
	   ========================================================== */
	var bewegt = false;   /* hat der Leser die Ansicht schon veraendert? */

	function start() {
		passen();
		START = startAusschnitt();
		vb = { x: START.x, y: START.y, w: START.w, h: START.h };
		anwenden();
	}

	/* Groessenaenderung der Buehne (Fenster, Drehen, Adressleiste am
	   Telefon): SOFORT neu rechnen, damit Karte und Punkte nie
	   auseinanderlaufen. Hat der Leser schon verschoben oder gezoomt,
	   bleiben Mitte und Massstab erhalten; sonst gilt die neue Startansicht. */
	function groesseGeaendert() {
		var r = buehne.getBoundingClientRect();
		if ( ! r.width || ! r.height ) { return; }
		/* Nur die Hoehe geaendert (Adressleiste am Telefon): Mitte und
		   Massstab behalten, nicht auf die Startansicht springen. */
		if ( START && Math.abs( r.width - BW ) < 2 ) { bewegt = true; }
		if ( Math.abs( r.width / r.height - ASP ) < 0.001 && START ) { anwenden(); return; }
		var anteil = vb.w / HEIM.w;
		var cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
		passen();
		START = startAusschnitt();
		if ( ! bewegt ) {
			vb = { x: START.x, y: START.y, w: START.w, h: START.h };
		} else {
			var w = anteil * HEIM.w;
			vb = klemmenAuf( { x: cx - w / 2, y: cy - w / ASP / 2, w: w, h: w / ASP } );
		}
		anwenden();
	}
	[ "wheel", "pointerdown", "keydown" ].forEach( function ( t ) {
		buehne.addEventListener( t, function () { bewegt = true; }, { passive: true } );
	} );
	Array.prototype.forEach.call( document.querySelectorAll( ".iz-reise-zeigen, .iz-reise-steuer button" ), function ( b ) {
		b.addEventListener( "click", function () { bewegt = true; } );
	} );

	start();
	if ( window.ResizeObserver ) {
		new ResizeObserver( groesseGeaendert ).observe( buehne );
	} else {
		window.addEventListener( "resize", groesseGeaendert );
	}
})();
