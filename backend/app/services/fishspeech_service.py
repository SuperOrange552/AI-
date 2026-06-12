import subprocess
from pathlib import Path
import datetime
import uuid
import os
from dotenv import load_dotenv
import logging
import asyncio
logger = logging.getLogger(__name__)
logger.setLevel(logging.DEBUG)

class FishSpeechService:
    """FishSpeech服务类,用于语音克隆和生成。"""

    def __init__(self):
        """初始化FishSpeechService"""
        load_dotenv()
        project_root = Path(os.getenv("PROJECT_ROOT"))
        
        self.base_path = project_root / 'external_modules' / 'fish-speech'
        self.checkpoint_path = self.base_path / 'checkpoints' / 'fish-speech-1.4'
        self.vqgan_path = self.checkpoint_path / 'firefly-gan-vq-fsq-8x1024-21hz-generator.pth'
        self.conda_env = os.getenv("FISH_SPEECH_CONDA_ENV")

    def run_command(self, command):
        """在指定的Conda环境中运行命令。"""
        full_command = f"conda run -n {self.conda_env} {command}"
        logger.debug(f"fishspeech: 执行命令: {command}")
        subprocess.run(full_command, shell=True, check=True, cwd=str(self.base_path))

    def clone_voice(self, audio_path, audio_prompt_wav_path):
        """
        克隆声音。

        参数:
        audio_path (str): 参考音频文件的路径
        output_path (str): 克隆npy的路径

        返回:
        str: 克隆声音的唯一标识符
        """
        command = f"python tools/vqgan/inference.py -i {audio_path} --checkpoint-path {self.vqgan_path} -o {audio_prompt_wav_path}"
        logger.debug(f"fishspeech: 执行命令: {command}")
        self.run_command(command)
        return audio_prompt_wav_path

    def generate_speech(self, text, prompt_text, prompt_npy_path, output_npy_path, output_wav_path):
        """
        生成语音。

        参数:
        text (str): 要转换为语音的文本
        prompt_npy_path (str): 语意prompt_npy的路径
        output_npy_path (str): 输出的npy文件路径
        output_wav_path (str): 输出的wav文件路径

        返回:
        tuple: 生成的npy文件路径和wav文件路径
        """
        # 生成语音特征
        self.run_command(f"python tools/llama/generate.py --text \"{text}\" --prompt-text \"{prompt_text}\"  --prompt-tokens {prompt_npy_path} "
                         f"--checkpoint-path {self.checkpoint_path} --num-samples 1 ")
        
        # 将特征转换为音频
        self.run_command(f"python tools/vqgan/inference.py -i codes_0.npy --checkpoint-path {self.vqgan_path} -o {output_wav_path}")
        return output_npy_path, output_wav_path

    def process_audio(self, avatar_path, wav_output_path):
        """处理音频文件"""
        try:
            subprocess.run([
                'C:/Users/cg/miniconda3/envs/fishspeech/Library/bin/ffmpeg.exe',
                '-i', avatar_path,
                '-acodec', 'pcm_s16le',
                '-ar', '16000',
                wav_output_path
            ], check=True, capture_output=True, text=True)
        except subprocess.CalledProcessError as e:
            raise
        return wav_output_path

    def generate_speech_edge_tts(self, text, output_wav_path, voice="zh-CN-XiaoxiaoNeural"):
        """
        使用 edge-tts 生成语音（无需声音克隆数据，降级方案）。

        参数:
        text (str): 要转换为语音的文本
        output_wav_path (Path or str): 输出的wav文件路径
        voice (str): edge-tts 声音名称，默认 zh-CN-XiaoxiaoNeural

        返回:
        str: 生成的wav文件路径
        """
        logger.info(f"edge-tts: 开始生成语音, 文本长度={len(text)}, 声音={voice}")
        try:
            import edge_tts

            async def _generate():
                communicate = edge_tts.Communicate(text, voice)
                await communicate.save(str(output_wav_path))

            asyncio.run(_generate())
            logger.info(f"edge-tts: 语音生成成功 -> {output_wav_path}")
            return str(output_wav_path)
        except Exception as e:
            logger.warning(f"edge-tts 生成失败: {e}, 降级使用静音占位")
            return self._generate_silent_audio(output_wav_path, text)

    def _generate_silent_audio(self, output_wav_path, text=""):
        """
        使用 ffmpeg 生成静音占位音频（所有 TTS 方案都失败时的最后兜底）。

        参数:
        output_wav_path (Path or str): 输出路径
        text (str): 用于估算时长的文本

        返回:
        str: 生成的wav文件路径
        """
        import math
        duration = max(3.0, len(text) * 0.3) if text else 3.0
        duration = math.ceil(duration)
        logger.warning(f"生成静音占位音频, 时长={duration}秒")

        ffmpeg_path = 'C:/Users/cg/miniconda3/envs/fishspeech/Library/bin/ffmpeg.exe'
        subprocess.run([
            ffmpeg_path, '-y',
            '-f', 'lavfi',
            '-i', f'anullsrc=r=16000:cl=mono',
            '-t', str(duration),
            '-acodec', 'pcm_s16le',
            '-ar', '16000',
            str(output_wav_path)
        ], check=True, capture_output=True, text=True)
        return str(output_wav_path)

    @staticmethod
    def is_fishspeech_available():
        """检查 FishSpeech 是否可用（conda 环境 + 模型文件齐全）"""
        project_root = Path(os.getenv("PROJECT_ROOT"))
        conda_env = os.getenv("FISH_SPEECH_CONDA_ENV")
        if not conda_env:
            return False
        checkpoint_path = project_root / 'external_modules' / 'fish-speech' / 'checkpoints' / 'fish-speech-1.4'
        model_ok = (checkpoint_path / 'model.pth').exists()
        vqgan_ok = (checkpoint_path / 'firefly-gan-vq-fsq-8x1024-21hz-generator.pth').exists()
        return model_ok and vqgan_ok


if __name__ == "__main__":
    # 使用示例
    fish_speech = FishSpeechService()
    
    unique_id = fish_speech.clone_voice("/path/to/reference_audio.wav", "unique_voice_id")
    output_audio = fish_speech.generate_speech("这是一测试文本", unique_id)
    print(f"生成的音频文件路径: {output_audio}")
