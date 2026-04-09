// main.js

// Map frame dimensions
var width = 960,
    height = 600;

// Create SVG container
var map = d3.select("#chart")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

// Projection and path
var projection = d3.geoAlbers();
var path = d3.geoPath().projection(projection);

// Load data
Promise.all([
    d3.csv("data/Chatham_municipalities.csv"),
    d3.json("data/Municipality.topojson")
]).then(callback);

function callback(data) {

    var csvData = data[0];
    var topoData = data[1];

    var objectName = Object.keys(topoData.objects)[0];

    var municipalities = topojson.feature(
        topoData,
        topoData.objects[objectName]
    ).features;

    // lookup table
    var popLookup = {};

    csvData.forEach(d => {
        var key = d.NAME ? d.NAME.trim().toUpperCase() : null;
        if (key) {
            popLookup[key] = +d.Population;
        }
    });

    // join
    municipalities.forEach(mun => {

        var munName = mun.properties.NAME
            ? mun.properties.NAME.trim().toUpperCase()
            : null;

        if (munName && popLookup[munName] !== undefined) {
            mun.properties.population = popLookup[munName];
        } else {
            mun.properties.population = null;
        }
    });

    // graticule
    var graticule = d3.geoGraticule().step([1,1]);

    var combined = {
        type: "FeatureCollection",
        features: municipalities.concat(graticule.lines())
    };

    projection.fitSize([width, height], combined);

    // I decided to go with more of a heat map color scheme (yellow for lower values leading to dark red)
    var popValues = Object.values(popLookup);

    var colorScale = d3.scaleQuantile()
        .domain(popValues)
        .range([
            "#ffffb2",
            "#fecc5c",
            "#fd8d3c",
            "#f03b20",
            "#bd0026"
        ]);

    // draw graticule
    map.append("path")
        .datum(graticule.outline())
        .attr("class", "gratBackground")
        .attr("d", path)
        .attr("fill", "none");

    map.selectAll(".gratLines")
        .data(graticule.lines())
        .enter()
        .append("path")
        .attr("class", "gratLines")
        .attr("d", path)
        .attr("fill", "none")
        .attr("stroke", "#999")
        .attr("stroke-width", 0.5);

    // draw municipalities
    map.selectAll(".municipality")
        .data(municipalities)
        .enter()
        .append("path")
        .attr("class", "municipality")
        .attr("d", path)
        .attr("fill", d =>
            d.properties.population !== null
                ? colorScale(d.properties.population)
                : "#ccc"
        )
        .attr("stroke", "#333")
        .attr("stroke-width", 0.5);

    // Add municipality labels to map
    map.selectAll(".mapLabel")
        .data(municipalities)
        .enter()
        .append("text")
        .attr("class", "mapLabel")
        .attr("x", d => path.centroid(d)[0])
        .attr("y", d => path.centroid(d)[1])
        .attr("text-anchor", "middle")
        .text(d => d.properties.NAME)
        .style("font-size", "10px")
        .style("fill", "black");

    // Add the bar chart below the map.
    setChart(csvData, colorScale);
}


// Functions constructed to create the bar chart.
function setChart(csvData, colorScale){

    var chartWidth = 960;
    var chartHeight = 400;

    var chart = d3.select("body")
        .append("svg")
        .attr("class", "chart")
        .attr("width", chartWidth)
        .attr("height", chartHeight);

    // Creating the scale.
    var yScale = d3.scaleLinear()
        .range([0, chartHeight])
        .domain([0, d3.max(csvData, d => +d.Population)]);

    // Graph bars.
    var bars = chart.selectAll(".bar")
        .data(csvData)
        .enter()
        .append("rect")
        .sort((a,b) => b.Population - a.Population)
        .attr("class", "bar")
        .attr("width", chartWidth / csvData.length - 2)
        .attr("x", (d,i) => i * (chartWidth / csvData.length))
        .attr("height", d => yScale(+d.Population))
        .attr("y", d => chartHeight - yScale(+d.Population))
        .attr("fill", d => colorScale(+d.Population));

    // labels set to display above bars
    chart.selectAll(".label")
        .data(csvData)
        .enter()
        .append("text")
        .sort((a,b) => b.Population - a.Population)
        .attr("class", "label")
        .text(d => d3.format(",")(d.Population))
        .attr("text-anchor", "middle")
        .attr("x", (d,i) => {
            var fraction = chartWidth / csvData.length;
            return i * fraction + (fraction / 2);
        })
        .attr("y", function(d){
            var value = +d.Population;
            var yPos = chartHeight - yScale(value);

            // 👇 KEY FIX: small bars = label above
            return value < 10000 
                ? yPos - 5      // above bar
                : yPos + 15;    // inside bar
        })
        .style("fill", function(d){
            return d.Population < 10000 ? "black" : "white";
        })
        .style("font-size", "10px");

    // Add municipality names under bars
    chart.selectAll(".barNames")
        .data(csvData)
        .enter()
        .append("text")
        .sort((a,b) => b.Population - a.Population) // IMPORTANT: match bar order
        .attr("class", "barNames")
        .attr("text-anchor", "middle")
        .attr("x", (d,i) => {
            var fraction = chartWidth / csvData.length;
            return i * fraction + (fraction / 2);
        })
        .attr("y", chartHeight - 5) // bottom of chart
        .text(d => d.NAME)
        .style("font-size", "9px")
        .style("fill", "black");

    // Title for the chart.
    chart.append("text")
        .attr("x", 180)
        .attr("y", 30)
        .attr("class", "chartTitle")
        .text("Population by Municipality");
}