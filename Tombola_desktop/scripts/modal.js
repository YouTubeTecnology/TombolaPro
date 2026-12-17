$(document).ready(function(){
  $("#openModal").click(function(){
    msgbox("Informazioni su","Tombola v2.3<br>&copy; 2019 Federico Arduini");
  });

  $(".close").click(function(){
    $("#modale-info").css("display","none");
  });
});

function msgbox(title, msg){
  $("#modale-info .close").html("&times; " + title);
  $("#modale-info .modal-body").html("<h4>" + msg + "</h4>");
  $("#modale-info").css("display","block");
}

/* per la finestra modale con i pulsanti */
function goToHome(){
  window.location = "index.html";
}

function closeModal(){
  $("#modale-info").css("display","none");
}