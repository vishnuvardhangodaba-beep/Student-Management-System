let students =
JSON.parse(localStorage.getItem("students")) || [];

let chart;

displayStudents();

function addStudent(){

let name =
document.getElementById("name").value;

let roll =
document.getElementById("roll").value;

let branch =
document.getElementById("branch").value;

let marks =
Number(document.getElementById("marks").value);

let photo =
document.getElementById("photo").files[0];

if(
name === "" ||
roll === "" ||
branch === "" ||
marks === ""
){
alert("Fill all fields");
return;
}

let photoURL = "";

if(photo){
photoURL = URL.createObjectURL(photo);
}

students.push({
name,
roll,
branch,
marks,
photo: photoURL
});

saveData();

document.getElementById("name").value = "";
document.getElementById("roll").value = "";
document.getElementById("branch").value = "";
document.getElementById("marks").value = "";
}

function saveData(){

localStorage.setItem(
"students",
JSON.stringify(students)
);

displayStudents();

}

function displayStudents(){

let table =
document.getElementById("studentList");

table.innerHTML = "";

students.forEach((student,index)=>{

let grade = "";

if(student.marks >= 90){
grade = "A";
}
else if(student.marks >= 75){
grade = "B";
}
else if(student.marks >= 50){
grade = "C";
}
else{
grade = "F";
}

table.innerHTML += `
<tr>

<td>
<img src="${student.photo}"
width="50"
height="50"
style="border-radius:50%;">
</td>

<td>${rank}</td>
<td>${student.name}</td>

<td>${student.roll}</td>

<td>${student.branch}</td>

<td>${student.marks}</td>

<td>${grade}</td>

<td>

<button onclick="editStudent(${index})">
Edit
</button>

<br><br>

<button onclick="generateCertificate(${index})">
Certificate
</button>

<br><br>

<button
class="deleteBtn"
onclick="deleteStudent(${index})">
Delete
</button>

</td>

</tr>
`;

});

document.getElementById("studentCount").innerText =
"Total Students: " + students.length;

calculateStatistics();
updateChart();
updateLeaderboard();
}

function editStudent(index){

let newMarks =
prompt(
"Enter New Marks",
students[index].marks
);

if(newMarks !== null){

students[index].marks =
Number(newMarks);

saveData();

}

}

function deleteStudent(index){

students.splice(index,1);

saveData();

}

function searchStudent(){

let searchValue =
document.getElementById("search")
.value
.toLowerCase();

let rows =
document.querySelectorAll("#studentList tr");

rows.forEach(row => {

row.classList.remove("highlight");

let text =
row.innerText.toLowerCase();

if(text.includes(searchValue) && searchValue !== ""){

row.style.display = "";
row.classList.add("highlight");

}
else if(searchValue === ""){

row.style.display = "";
}
else{

row.style.display = "none";

}

});

}

function calculateStatistics(){

if(students.length === 0){

document.getElementById("topper").innerText =
"🏆 Topper: None";

document.getElementById("average").innerText =
"📊 Average Marks: 0";

return;
}

let topper = students[0];

students.forEach(student => {

if(student.marks > topper.marks){
topper = student;
}

});

let highestMarks =
students[0].marks;

let lowestMarks =
students[0].marks;

let totalMarks = 0;

students.forEach(student => {
totalMarks += student.marks;

if(student.marks > highestMarks){
highestMarks = student.marks;
}

if(student.marks < lowestMarks){
lowestMarks = student.marks;
}

});

let average =
(totalMarks / students.length).toFixed(2);

document.getElementById("topper").innerText =
`🏆 Topper: ${topper.name} (${topper.marks})`;

document.getElementById("average").innerText =
`📊 Average Marks: ${average}`;

document.getElementById("highestMarks").innerText =
`🥇 Highest Marks: ${highestMarks}`;

document.getElementById("lowestMarks").innerText =
`📉 Lowest Marks: ${lowestMarks}`;


}

function resetSearch(){

document.getElementById("search").value = "";

let rows =
document.querySelectorAll("#studentList tr");

rows.forEach(row => {

row.style.display = "";
row.classList.remove("highlight");

});

}

function updateChart(){

let highPerformers = 0;
let goodPerformers = 0;
let averageStudents = 0;
let lowPerformers = 0;

students.forEach(student => {

if(student.marks >= 90){
highPerformers++;
}
else if(student.marks >= 75){
goodPerformers++;
}
else if(student.marks >= 50){
averageStudents++;
}
else{
lowPerformers++;
}

});

if(chart){
chart.destroy();
}

const ctx =
document.getElementById("studentChart");

chart = new Chart(ctx, {

type:"pie",

data:{
labels:[
"🏆 High Performers",
"👍 Good Performers",
"📚 Average Students",
"⚠ Need Improvement"
],

datasets:[{
data:[
highPerformers,
goodPerformers,
averageStudents,
lowPerformers
]
}]
},

options:{
responsive:true,
maintainAspectRatio:false,
plugins:{
legend:{
position:"top"
}
}
}

});

}


const themeBtn =
document.getElementById("themeBtn");

themeBtn.addEventListener("click", () => {

document.body.classList.toggle("dark");

if(document.body.classList.contains("dark")){
themeBtn.innerText = "☀ Light Mode";
}
else{
themeBtn.innerText = "🌙 Dark Mode";
}

});

function exportCSV(){

let csv =
"Name,Roll,Branch,Marks\n";

students.forEach(student => {

csv +=
`${student.name},
${student.roll},
${student.branch},
${student.marks}\n`;

});

let blob =
new Blob([csv], {type:"text/csv"});

let a =
document.createElement("a");

a.href =
URL.createObjectURL(blob);

a.download =
"students.csv";

a.click();

}

function updateLeaderboard(){

if(students.length === 0){

document.getElementById("leaderboard").innerHTML =
"No Students Added";

return;

}

let sortedStudents =
[...students].sort((a,b) => b.marks - a.marks);

let leaderboardHTML = "";

let rankedStudents =
[...students].sort((a,b)=>b.marks-a.marks);

students.forEach((student,index)=>{

let rank =
rankedStudents.findIndex(
s => s.roll === student.roll
) + 1;

let medal = "";

if(index === 0){
medal = "🥇";
}
else if(index === 1){
medal = "🥈";
}
else if(index === 2){
medal = "🥉";
}

leaderboardHTML += `
<p>
${medal} Rank ${index + 1} :
${student.name} (${student.marks})
</p>
`;

});

document.getElementById("leaderboard").innerHTML =
leaderboardHTML;

}


function generateCertificate(index){

let student = students[index];

let grade = "";

if(student.marks >= 90){
grade = "A";
}
else if(student.marks >= 75){
grade = "B";
}
else if(student.marks >= 50){
grade = "C";
}
else{
grade = "F";
}

let certificateWindow = window.open("", "_blank");

certificateWindow.document.write(`

<html>

<head>

<title>Certificate</title>

<style>

body{
font-family:Arial;
text-align:center;
padding:50px;
}

.certificate{
border:8px solid gold;
padding:30px;
border-radius:15px;
}

h1{
color:darkblue;
}

</style>

</head>

<body>

<div class="certificate">

<h1>🏆 Certificate of Achievement</h1>

<h2>${student.name}</h2>

<p>Roll Number: ${student.roll}</p>

<p>Branch: ${student.branch}</p>

<p>Marks: ${student.marks}</p>

<p>Grade: ${grade}</p>

<h3>Successfully Completed Student Evaluation</h3>

</div>

</body>

</html>

`);

}

function filterBranch(){

let branch =
document.getElementById("branchFilter").value;

let rows =
document.querySelectorAll("#studentList tr");

rows.forEach(row => {

if(branch === "All"){

row.style.display = "";

}
else{

if(row.innerText.includes(branch)){
row.style.display = "";
}
else{
row.style.display = "none";
}

}

});

}

function sortHighToLow(){

students.sort((a,b) => b.marks - a.marks);

saveData();

}

function sortLowToHigh(){

students.sort((a,b) => a.marks - b.marks);

saveData();

}
