var express = require('express');
var cors = require('cors');
var app = express();						/* importazione mod. express */
var http = require('http').Server(app);		/* viene aperta la porta 3000 */
var io = require('socket.io')(http);		/* importazione socket.io */
var helmet = require('helmet');				/* per aumentare la sicurezza */
var bodyParser = require('body-parser');	/* per le richieste post */
var compression = require('compression');	/* compressione risposte (più veloce) */
var fs = require('fs');						/* scrittura file json */

/* caricamento file */
var raw = fs.readFileSync('./numeriEstratti/numeriEstratti.json');
var partita = JSON.parse(raw);			// leggo il json e lo trasformo in un oggetto
if(!partita.giocatori) partita.giocatori = new Array();		// elenco giocatori (username)
if(!partita.vincitori) partita.vincitori = new Array();		// storico vincitori dei round
if(typeof partita.inCorso === 'undefined') partita.inCorso = false;	// la partita va avviata esplicitamente
console.log("% caricamento JSON");

/* salvataggio della partita su file */
function salvaPartita(){
	fs.writeFileSync('./numeriEstratti/numeriEstratti.json', JSON.stringify(partita));
	console.log("% scrittura JSON");
}

app.use(helmet());						// indico che sto usando HELMET
app.use(compression());					// risposte compresse (pagina più veloce)
app.use(cors());
app.use(express.static(__dirname, {		// vengono resi fruibili tutti i contenuti della cartella
	setHeaders: function(res, path){
		// le pagine html si ricaricano sempre, gli altri file restano in cache per 1 ora
		if(path.indexOf('.html') !== -1){
			res.setHeader('Cache-Control', 'no-cache');
		}else{
			res.setHeader('Cache-Control', 'public, max-age=3600');
		}
	}
}));
app.use(bodyParser.json());

// quando un utente (tabellone o estrattore) si connette viene emesso un messaggio
io.on('connection', function(socket){
	console.log('=> ricevuta una richiesta in entrata');
	socket.emit('stato partita', partita);			// comunico subito se la partita è iniziata
	socket.on('disconnect', function(){					/* abbandono tabellone/estrazione */
		console.log('<= un client si è disconnesso');
	});

	socket.on('nuovo numero', function(obj){			/* estratto nuovo numero */
		if(partita.inCorso !== true){				/* la partita non è ancora iniziata */
			console.log("% estrazione ignorata: partita non iniziata");
			return;
		}

		var numEstr = obj.numero;
		var giocCurr = obj.giocataCorrente;

		partita.numeriEstratti.unshift(numEstr[0]);	/* per evitare l'array nell'array */
		partita.giocataCorrente = giocCurr;

		salvaPartita();
		io.emit('nuovo numero estratto', partita);		// comunico che un nuovo numero è stato estratto
	});

	socket.on('registra giocatore', function(nome){		/* un giocatore inserisce la propria username */
		nome = String(nome || '').trim().slice(0, 20);
		if(nome.length === 0) return;

		if(partita.giocatori.indexOf(nome) < 0){
			partita.giocatori.push(nome);
			salvaPartita();
			console.log("% giocatore registrato: " + nome);
		}
		io.emit('elenco aggiornato', partita);
	});

	socket.on('nuovo vincitore', function(obj){			/* l'estrattore dichiara il vincitore del round */
		if(partita.inCorso !== true){				/* la partita non è ancora iniziata */
			console.log("% vincitore ignorato: partita non iniziata");
			return;
		}

		var nome = String(obj && obj.nome || '').trim().slice(0, 20);
		var giocata = String(obj && obj.giocata || '').trim().slice(0, 20);
		if(nome.length === 0 || giocata.length === 0) return;

		partita.vincitori.unshift({ nome: nome, giocata: giocata });
		salvaPartita();
		console.log("% vincitore dichiarato: " + giocata + " - " + nome);
		io.emit('vincitore dichiarato', partita);
	});

	socket.on('numeri vincitori', function(obj){			/* la cartella del vincitore comunica i numeri vincenti */
		if(!partita.vincitori || partita.vincitori.length === 0) return;

		var numeri = (obj && Array.isArray(obj.numeri)) ? obj.numeri.slice(0, 15) : [];
		numeri = numeri.filter(function(n){
			n = parseInt(n, 10);
			return n >= 1 && n <= 90;
		});
		if(numeri.length === 0) return;

		partita.vincitori[0].numeri = numeri;
		salvaPartita();
		console.log("% numeri vincenti salvati: " + numeri.join(", "));
		io.emit('vincitore dichiarato', partita);
	});

	socket.on('inizia partita', function(){			/* l'estrattore avvia la partita */
		if(partita.inCorso === true) return;
		partita.inCorso = true;
		salvaPartita();
		console.log("% partita iniziata");
		io.emit('stato partita', partita);
	});

	socket.on('termina partita', function(){			/* l'estrattore termina la partita */
		if(partita.inCorso !== true) return;
		partita.inCorso = false;
		salvaPartita();
		console.log("% partita terminata");
		io.emit('stato partita', partita);
	});

	socket.on('nuova partita', function(){
		// ricostruisco l'oggetto partita con dati vuoti
		partita.numeriEstratti = new Array();
		partita.giocataCorrente = 0;
		partita.vincitori = new Array();		// i giocatori restano registrati
		partita.inCorso = false;				// la partita va riavviata manualmente
		salvaPartita();

		io.emit('partita ricominciata');
		io.emit('stato partita', partita);
		console.log("% nuova partita iniziata");
	});
});

// richiesta lettura numeri estratti
app.get('/leggiNumeri', function(req, res){
	res.send(partita);
	console.log("% lettura JSON");
});

var PORT = process.env.PORT || 3000;		/* porta da variabile d'ambiente (hosting) o 3000 (locale) */

http.listen(PORT, function(){
	// quando sono in ascolto nella porta scelta
	console.log("--{ Server in ascolto nella porta " + PORT + " }--");
	console.log("--{ per terminare il server chiudere questa finestra o premere CTRL + C }--");
});