#!/bin/bash
# 기존 배포 폴더 삭제 후 새로 생성 (이전 파일 찌꺼기 방지)
rm -rf /home/ubuntu/test-test
mkdir -p /home/ubuntu/test-test
chown ubuntu:ubuntu /home/ubuntu/test-test