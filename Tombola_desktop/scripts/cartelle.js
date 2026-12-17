var cartella1 = '';

$(document).ready(function(){
    // la cartella viene salvata nel browser: un ricaricamento non genera numeri nuovi
    cartella1 = ottieniCartella('tombolaCartella');
    $(".tabellone").html(cartella1);
    $(".tabellone2").html(ottieniCartella('tombolaCartella2'));

    /*$("table").on("click",".casella",function(){
        var id = $(this).attr("id");
        $(".cas-" + id).toggleClass("casellaCoperta");
    });*/
    $(".casella").click(function(){
        if(!partitaInCorso) return;					/* partita non iniziata: caselle non accessibili */
        if($(this).hasClass("casellaVincitore")) return;		/* i numeri vincenti non si toccano */
        var id = $(this).attr("id");
        $(".cas-" + id).toggleClass("casellaCoperta");
    });
});

function generaCartella(){
    var arrayNum = popolaArray();
    var s = '<table class="table table-borderless" id="tabella">'
    
    for(i=0;i<3;i++){
        s += '<tr>';
        var nBianchi = 0;
        var nNumeri = 0;

        for(j=0;j<9;j++){
            if(nBianchi < 4 && inseriscoSpazio()){
                s += '<td class="casella">&nbsp;</td>';
                nBianchi++;
            }else{
                if(nNumeri < 5){
                    var rndPos = Math.floor(Math.random() * arrayNum.length + 1);
                    var num = arrayNum.splice((rndPos - 1), 1);
                    s += '<td class="casella cas-' + num + '" id="' + num + '">' + num + '</td>';
                    nNumeri++;
                }else{
                    s += '<td class="casella">&nbsp;</td>';
                }
            }
        }

        s += '</tr>';
    }

    s += '</table>';
    return s;
}

function inseriscoSpazio(){
    return Math.floor(Math.random() * 2);
}

function popolaArray(){
    var a = new Array();
    
    for(i=0;i<90;i++){
        a[i] = i + 1;
    }

    return a;
}

function aggiungiCartella(){
    $(".tabellone2").slideToggle("slow");
}

/* la cartella viene recuperata dal browser (o generata e salvata la prima volta) */
function ottieniCartella(chiave){
    var salvata = null;
    try{ salvata = localStorage.getItem(chiave); }catch(e){}

    if(salvata && salvata.indexOf('<table') === 0) return salvata;

    var nuova = generaCartella();
    try{ localStorage.setItem(chiave, nuova); }catch(e){}
    return nuova;
}

/* le vecchie cartelle vengono eliminate solo quando la partita finisce */
function svuotaCartelleSalvate(){
    try{
        localStorage.removeItem('tombolaCartella');
        localStorage.removeItem('tombolaCartella2');
    }catch(e){}
}

/* ripristino manuale delle cartelle: consentito solo fuori dalla partita */
function ripristinaCartella(){
    if(partitaInCorso){
        msgbox("Partita in corso", "Durante la partita non è possibile ripristinare le cartelle.");
        return;
    }
    svuotaCartelleSalvate();
    location.reload();
}

/* gestione username del giocatore */
var socketCartella = null;
var partitaInCorso = false;				/* true solo quando l'estrattore avvia la partita */
var giocate = new Array("ambo", "terna", "quaterna", "cinquina", "decina", "tombola", "tombolino");
var giocatePunti = new Array(2, 3, 4, 5, 10, 15, 15);		/* quanti numeri servono per ogni giocate */

$(document).ready(function(){
    aggiornaStatoPartita(false);		/* finché non arriva lo stato dal server le caselle restano bloccate */
    socketGiocatore();					/* mi collego subito per ricevere l'eventuale cambio di stato */

    var nome = localStorage.getItem('tombolaUsername');

    if(nome){
        mostraNome(nome);
        registraGiocatore(nome);
    }else{
        $("#modale-username").css("display","block");
        $("#inputUsername").focus();
    }

    $("#inputUsername").keydown(function(e){
        if(e.which === 13){		// premuto invio
            confermaUsername();
        }
    });

    // se la pagina viene aperta dopo la proclamazione, marco subito i numeri vincenti
    $.ajax({
        url: 'leggiNumeri',
        contentType: 'application/json',
        success: function(response){
            aggiornaStatoPartita(response);
            applicaVincito(response);
        }
    });
});

/* apro o blocco le caselle in base allo stato della partita */
function aggiornaStatoPartita(p){
    partitaInCorso = (p === true) || !!(p && p.inCorso === true);

    if(partitaInCorso){
        $("body").removeClass("partitaBloccata");
        $("#avvisoPartita").hide();
        $("#btnRipristina").hide();		/* dentro la partita non si ripristinano le cartelle */
    }else{
        $("body").addClass("partitaBloccata");
        $("#avvisoPartita").show();
        $("#btnRipristina").show();
    }
}

function socketGiocatore(){
    if(socketCartella === null){
        socketCartella = io({ transports: ['websocket'] });

        // se il websocket viene bloccato riprovo con il trasporto di default
        socketCartella.on('connect_error', function(){
            if(socketCartella.io.opts.transports.length === 1){
                socketCartella.io.opts.transports = ['polling', 'websocket'];
                if(socketCartella.io.engine) socketCartella.io.engine.close();
                socketCartella.connect();
            }
        });

        // quando viene proclamato un vincitore marco i numeri sulla mia cartella
        socketCartella.on('vincitore dichiarato', function(response){
            applicaVincito(response);
        });

        // cambio di stato della partita (inizio/fine) comunicato dall'estrattore
        socketCartella.on('stato partita', function(response){
            aggiornaStatoPartita(response);
        });

        // con una nuova partita tolgo i numeri vincenti e genero cartelle nuove
        socketCartella.on('partita ricominciata', function(){
            svuotaCartelleSalvate();
            location.reload();
        });
    }
    return socketCartella;
}

function mostraNome(nome){
    $("#nomeGiocatore").html(nome);
}

/* comunico al server la username del giocatore */
function registraGiocatore(nome){
    socketGiocatore().emit('registra giocatore', nome);
}

function confermaUsername(){
    var nome = $("#inputUsername").val().replace(/^\s+|\s+$/g, '');

    if(nome.length === 0){
        $("#inputUsername").attr("placeholder", "Inserisci un nome!");
        return;
    }

    localStorage.setItem('tombolaUsername', nome);
    $("#modale-username").css("display","none");
    mostraNome(nome);
    registraGiocatore(nome);

    // se la partita è già in corso ricalcolo subito i numeri vincenti con il nuovo nome
    if(statoPartitaCorrente) applicaVincito(statoPartitaCorrente);
}

function cambiaNome(){
    $("#inputUsername").val(localStorage.getItem('tombolaUsername') || '');
    $("#modale-username").css("display","block");
    $("#inputUsername").focus();
}

/* se i vincitori proclamati sono io, marco i numeri sulla cartella */
var statoPartitaCorrente = null;		/* ultimo stato letto: serve per riapplicare i marchi */

function applicaVincito(partita){
    if(!partita) return;
    statoPartitaCorrente = partita;

    if(!partita.vincitori || partita.vincitori.length === 0) return;

    var mioNome = localStorage.getItem('tombolaUsername') || '';
    if(mioNome.length === 0) return;			// nessuna username inserita

    // ricostruisco da zero i marchi: restano segnati TUTTI i numeri vinti da me
    var marchi = {};					// numero -> elenco delle giocate fatte con quel numero

    // i vincitori vengono dal più recente al meno recente: li scorro all'inverso per ordine cronologico
    for(var i = partita.vincitori.length - 1; i >= 0; i--){
        var v = partita.vincitori[i];
        if(v.nome !== mioNome) continue;			// il vincitore non sono io

        var idx = giocate.indexOf(v.giocata);
        var nQuanti = (idx >= 0) ? giocatePunti[idx] : 2;

        var numeri = v.numeri;
        if(!numeri || numeri.length === 0){
            // i numeri non sono ancora salvati: li ricavo solo per l'ultimo vincitore
            if(i !== 0) continue;

            numeri = calcolaNumeriVincita(partita, nQuanti);
            if(numeri.length > 0){
                socketGiocatore().emit('numeri vincitori', { numeri: numeri });
            }
        }

        (numeri || []).forEach(function(n){
            n = parseInt(n, 10);
            if(!marchi[n]) marchi[n] = new Array();
            if(marchi[n].indexOf(v.giocata) < 0) marchi[n].push(v.giocata);	// ambo, terna, ...
        });
    }

    marcaNumeri(marchi, partita.numeriEstratti);
}

/* numeri della cartella già estratti, dal più recente al meno recente */
function calcolaNumeriVincita(partita, nQuanti){
    var estratti = partita.numeriEstratti || [];
    var numeri = new Array();

    for(var i = 0; i < estratti.length && numeri.length < nQuanti; i++){
        var n = parseInt(estratti[i], 10);
        if($(".cas-" + n).length > 0){		// il numero è presente sulla mia cartella
            numeri.push(n);
        }
    }

    return numeri;
}

/* coloro i numeri vincenti e li rendo non toccabili, indicando le giocate che hanno fatto */
function marcaNumeri(marchi, estratti){
    estratti = estratti || [];

    Object.keys(marchi).forEach(function(n){
        n = parseInt(n, 10);
        var cella = $(".cas-" + n);
        if(cella.length === 0) return;

        var lista = marchi[n];			// es. ["ambo", "terna"]
        cella.addClass("casellaVincitore").removeClass("casellaCoperta");
        cella.attr("data-giocate", lista.join(" + "));		// es. "ambo + terna"

        // nel tooltip mostro anche a quale estrazione è uscito il numero
        var pos = -1;
        for(var i = 0; i < estratti.length; i++){
            if(parseInt(estratti[i], 10) === n){ pos = i; break; }
        }
        var nEstrazione = (pos >= 0) ? (estratti.length - pos) : 0;
        cella.attr("title", lista.join(", ") + (nEstrazione > 0 ? " · uscito alla " + nEstrazione + "ª estrazione" : ""));

        $("#legendaVincitori").show();
    });
}