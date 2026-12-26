# Stage 1: Build (ใช้ Node.js แปลงโค้ด React เป็นไฟล์นิ่งใน dist/)
FROM node:22-slim AS build
WORKDIR /app

# ก๊อป package.json มาลงไลบรารีก่อน เพื่อทำ Layer Cache
COPY package.json ./
RUN npm install

# ก๊อปโค้ดที่เหลือทั้งหมด แล้วสั่ง Build
COPY . ./
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Stage 2: Runtime (ใช้ Nginx ตัวเล็กจิ๋วเสิร์ฟไฟล์ dist/)
FROM nginx:alpine AS final

# นำไฟล์ตั้งค่า Nginx ของเราไปทับค่าเริ่มต้น
COPY nginx.conf /etc/nginx/conf.d/default.conf

# ก๊อปเฉพาะโฟลเดอร์ dist/ ที่ Build เสร็จแล้วจาก Stage 1 มาวาง
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]