#!/bin/bash
# run.sh <nome> <segundos de carga>  (JAVA_OPTS e EXTRA opcionais no ambiente)
N=$1; SECS=$2
docker network create n >/dev/null
docker run -d --name db --network n -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=nl postgres:18 >/dev/null
until docker exec db pg_isready -h 127.0.0.1 -q; do sleep 1; done
J=(); [ -n "$JAVA_OPTS" ] && J=(-e "JAVA_OPTS=$JAVA_OPTS")
for e in $EXTRA; do J+=(-e "$e"); done
T0=$(date +%s)
docker run -d --name app --network n -p 8080:8080 --memory=512m --memory-swap=512m --cpus=0.15 \
  -e SPRING_PROFILES_ACTIVE=prod -e PORT=8080 -e JWT_SECRET=ci-only-secret-32-chars-minimum-xxxxx \
  -e "SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/nl?user=postgres" -e FRONTEND_URLS=http://localhost \
  -e JAVA_TOOL_OPTIONS=-Xlog:gc "${J[@]}" app >/dev/null
CG=/sys/fs/cgroup/system.slice/docker-$(docker inspect -f '{{.Id}}' app).scope
alive() { [ "$(docker inspect -f '{{.State.Running}}' app)" = true ]; }
( while alive; do
    A=$(awk '/^anon /{print int($2/1048576)}' $CG/memory.stat 2>/dev/null); C=$(($(cat $CG/memory.current 2>/dev/null || echo 0)/1048576))
    P=$(($(cat $CG/memory.peak 2>/dev/null || echo 0)/1048576))
    [ -n "$A" ] && echo "$(($(date +%s)-T0)) $A $C $P"; sleep 5; done ) > mem.txt &
until curl -sf -m 5 localhost:8080/health >/dev/null; do alive || break; [ $(($(date +%s)-T0)) -gt 900 ] && break; sleep 2; done
UP=$(($(date +%s)-T0)); : > h.txt
if alive; then
  ( while alive; do curl -s -o /dev/null -m 5 -w '%{http_code} %{time_total}\n' localhost:8080/health >> h.txt; sleep 5; done ) &
  timeout $((SECS+120)) node memtest/load.mjs http://localhost:8080 $SECS 1000 > load.txt 2>&1
fi
cp h.txt h0.txt; M0=$(tail -1 mem.txt); timeout 400 node memtest/burst.mjs > b.txt 2>&1; sleep 6; M1=$(tail -1 mem.txt); cp h0.txt h.txt
END=$(($(date +%s)-T0))
ST=$(docker inspect -f 'running={{.State.Running}} oom={{.State.OOMKilled}} exit={{.State.ExitCode}} start={{.State.StartedAt}} fim={{.State.FinishedAt}}' app)
docker logs app > app.txt 2>&1; docker stop app >/dev/null
note() { echo "::notice title=$N $1::$(tr '\n' '|' | sed 's/%/%25/g')"; }
{ echo "$ST up=${UP}s total=${END}s"; grep -o 'Started LoginApplication.*' app.txt
  echo "pico anon=$(sort -k2n mem.txt|tail -1|cut -d' ' -f2) pico cgroup=$(tail -1 mem.txt|cut -d' ' -f4)"
  echo "health ok=$(grep -c ^200 h.txt) falha=$(grep -vc ^200 h.txt) max=$(sort -k2n h.txt|tail -1)"
  grep RESULT load.txt; echo "antes da rajada: $M0 / depois: $M1 (t anon cgroup pico)"; cat b.txt | head -3; } | note resumo
awk 'NR%6==1{printf "%s:%s/%s ",$1,$2,$3}' mem.txt | note "serie t:anon/cgroup"
{ grep -c 'Pause' app.txt; grep 'Pause Full' app.txt | tail -3; grep 'Pause' app.txt | tail -3; grep -iE 'OutOfMemory|ERROR' app.txt | head -5; grep -E '^(ERR|WS|Error)' load.txt | sort | uniq -c | head; } | cut -c1-250 | note gc
