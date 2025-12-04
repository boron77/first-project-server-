const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors({ origin: "http://localhost:5173", methods: ["GET", "POST"] }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",  // 중요: "*"는 '모든 주소 허용'이라는 뜻입니다. (MVP니까 이렇게 해도 괜찮아요!)
    methods: ["GET", "POST"]
  }
});

// [중요] 접속한 플레이어들의 정보를 저장할 객체 (서버 메모리)
let players = {};

io.on('connection', (socket) => {
  console.log(`유저 접속됨: ${socket.id}`);

  // 1. 새로운 플레이어 정보 생성
  players[socket.id] = {
    rotation: 0,
    x: 400, // 초기 위치 (나중엔 랜덤으로 해도 됨)
    y: 300,
    playerId: socket.id,
    isStudying: false,
    studyTime: '00:00:00'
  };

  // 2. 접속한 클라이언트에게 '현재 존재하는 모든 플레이어' 정보 전송
  socket.emit('currentPlayers', players);

  // 3. 다른 클라이언트들에게 '새로운 플레이어가 왔다'고 알림
  socket.broadcast.emit('newPlayer', players[socket.id]);

  // 4. 플레이어 이동 처리
  socket.on('playerMove', (movementData) => {
    if (players[socket.id]) {
      players[socket.id].x = movementData.x;
      players[socket.id].y = movementData.y;
      
      // 이동 정보 브로드캐스트
      socket.broadcast.emit('friendMove', players[socket.id]);
    }
  });

  // 5. 공부 시간 업데이트 처리
  socket.on('studyUpdate', (data) => {
    if (players[socket.id]) {
      players[socket.id].studyTime = data.time;
      // 시간 정보 브로드캐스트 (playerId 포함)
      socket.broadcast.emit('friendStudyUpdate', {
        playerId: socket.id,
        time: data.time
      });
    }
  });

  // 6. 연결 해제 (퇴장) 처리
  socket.on('disconnect', () => {
    console.log(`유저 나감: ${socket.id}`);
    
    // 장부에서 삭제
    delete players[socket.id];
    
    // 다른 사람들에게 '얘 나갔어'라고 알림
    io.emit('disconnectUser', socket.id);
  });
});

server.listen(3001, () => {
  console.log('--- 다중 접속 서버 실행 중 (Port 3001) ---');

});
