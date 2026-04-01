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

    console.log("CSV sample:", csvData[0]);
    console.log("TopoJSON objects:", Object.keys(topoData.objects));

    var objectName = Object.keys(topoData.objects)[0];

    var municipalities = topojson.feature(
        topoData,
        topoData.objects[objectName]
    ).features;

    console.log("Feature count:", municipalities.length);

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
            console.warn("No match for:", munName);
            mun.properties.population = null;
        }
    });

    // graticule
    var graticule = d3.geoGraticule().step([1,1]);

    // fit projection to BOTH data + graticule
    var combined = {
        type: "FeatureCollection",
        features: municipalities.concat(graticule.lines())
    };

    projection.fitSize([width, height], combined);

    // color scale
    var popValues = Object.values(popLookup);

    var colorScale = d3.scaleSequential()
        .domain([d3.min(popValues), d3.max(popValues)])
        .interpolator(d3.interpolateBlues);

    // draw graticule in background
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

}