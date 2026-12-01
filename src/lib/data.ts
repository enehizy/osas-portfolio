import { Globe, Plug, Smartphone, Zap } from '@lucide/svelte';
import type { Component } from 'svelte';

export interface Project {
	id: string;
	name: string;
	description: string;
	technologies: string[];
	image: string;
	video?: string;
	visitUrl?: string;
}

export interface Service {
	id: string;
	title: string;
	description: string;
	icon: Component;
}

export const webProjects: Project[] = [
	{
		id: 'video-call',
		name: 'Osas Video Call',
		description:
			'Real-time video calling application built with WebRTC and WebSockets for seamless peer-to-peer communication.',
		technologies: ['HTML', 'CSS', 'TypeScript', 'WebSockets', 'Node.js', 'WebRTC'],
		image: '/video-call-app.png',
		visitUrl: 'https://openc-signalling-server.onrender.com/'
	},
	{
		id: 'paino-app',
		name: 'Paino Web App',
		description: 'Play the Paino omline',
		technologies: ['Reacte', 'TypeScript', 'CSS'],
		image: '/paino-app.png',
		visitUrl: 'https://paino-xc29.vercel.app/'
	},
	{
		id: 'music-player',
		name: 'Sound Aura',
		description:
			'Modern music player application integrated with Spotify API for streaming and playlist management.',
		technologies: ['React', 'Spotify API', 'TypeScript', 'CSS'],
		image: '/sound-aura.png',
		visitUrl: 'https://enehizy-music-player.vercel.app/'
	},
	{
		id: 'Jessica-s-Porfolio',
		name: 'Jessica-s Porfolio',
		description: 'Porfolio for a  Professional product Designer',
		technologies: ['Svelte', 'TypeScript', 'CSS'],
		image: '/jessica-porfolio.png',
		visitUrl: 'https://jessicatepu-portfolio.vercel.app/'
	}
];

export const mobileProjects: Project[] = [
	{
		id: 'transact',
		name: 'Transact',
		description:
			'Fintech mobile application for secure financial transactions and account management.',
		technologies: ['React Native', 'Expo', 'TypeScript'],
		image: '/transact.jpg',
		video: '/transact.mp4'
	},
	{
		id: 'job-hunting',
		name: 'Job Hunting App',
		description:
			'Comprehensive job search platform connecting candidates with opportunities in tech industry.',
		technologies: ['React Native', 'Expo', 'TypeScript'],
		image: '/job-hunting.png',
		video: '/job-hunting-app.mp4'
	},
	{
		id: 'Alert-Bible',
		name: 'Alert Bible',
		description: 'Bible App that Give Schedulled notifications of bible playlist.',
		technologies: ['React Native', 'Expo', 'TypeScript'],
		image: '/bible.jpg',
		video: '/bible.mp4'
	}
];

export const services: Service[] = [
	{
		id: 'web-dev',
		title: 'Web Development',
		description:
			'Building responsive, high-performance web applications with React and TypeScript, seamlessly engineered to consume complex backend APIs, handle real-time state, and process dynamic data workflows.',
		icon: Globe
	},
	{
		id: 'mobile-dev',
		title: 'Mobile Development',
		description:
			'Creating production-ready iOS and Android apps using React Native and Expo, optimized for secure API authentication, offline-first data synchronization, and smooth client-to-server communication.',
		icon: Smartphone
	},
	{
		id: 'real-time',
		title: 'Real-time Features',
		description:
			'Implementing low-latency WebSockets, WebRTC, and event-driven architectures to power live chat, real-time dashboards, and instant bidirectional API data streaming.',
		icon: Zap
	},
	{
		id: 'api-integration',
		title: 'API Integration',
		description:
			'Architecting seamless data layers to connect your app with custom REST/GraphQL endpoints, secure fintech payment gateways, Web3 smart contracts, and third-party ecosystems like Spotify.',
		icon: Plug
	}
];

const devicon = (path: string) =>
	`https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${path}`;

export const skillLogos = [
	{ name: 'React', logo: devicon('react/react-original.svg') },
	{ name: 'TypeScript', logo: devicon('typescript/typescript-original.svg') },
	{ name: 'JavaScript', logo: devicon('javascript/javascript-original.svg') },
	{ name: 'Node.js', logo: devicon('nodejs/nodejs-original.svg') },
	{ name: 'React Native', logo: devicon('react/react-original.svg') },
	{ name: 'HTML', logo: devicon('html5/html5-original.svg') },
	{ name: 'CSS', logo: devicon('css3/css3-original.svg') },
	{ name: 'Git', logo: devicon('git/git-original.svg') },
	{ name: 'Expo', logo: devicon('expo/expo-original.svg') },
	{ name: 'WebRTC', logo: devicon('webrtc/webrtc-original.svg') }
];
