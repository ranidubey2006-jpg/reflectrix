// Define simple levels. Each level is an array of strings for readability.
// Cell characters:
// '.' = empty
// '#' = wall
// 'S' = source with direction encoded separately in level meta
// 'E' = exit
// Mirror placements in 'solution' are objects: {x,y,type} where type is '/' or '\'
// For the web demo we'll include a few levels and you can add to the array.

const LEVELS = [
  {
    rows: 8, cols: 8,
    grid: [
      "########",
      "#S.....#",
      "#......#",
      "#......#",
      "#......#",
      "#......#",
      "#.....E#",
      "########"
    ],
    source: {x:1,y:1, dir: [1,0]}, // from (1,1) pointing right
    solution: [
      {x:4,y:1,type:'\\'},
      {x:4,y:4,type:'/'}
    ]
  },

  {
    rows:8, cols:8,
    grid:[
      "########",
      "#S.....#",
      "#......#",
      "#..#...#",
      "#..#...#",
      "#......#",
      "#.....E#",
      "########"
    ],
    source:{x:1,y:1,dir:[0,1]}, // down
    solution:[
      {x:1,y:4,type:'/'},
      {x:4,y:4,type:'\\'},
      {x:4,y:6,type:'\\'}
    ]
  },

  {
    rows:10, cols:10,
    grid:[
      "##########",
      "#S.......#",
      "#........#",
      "#..##....#",
      "#........#",
      "#...#....#",
      "#........#",
      "#......E.#",
      "#........#",
      "##########"
    ],
    source:{x:1,y:1,dir:[1,0]},
    solution:[
      {x:7,y:1,type:'/'},
      {x:7,y:6,type:'\\'},
      {x:2,y:6,type:'/'}
    ]
  },

  // Add more levels up to 10 as you like
